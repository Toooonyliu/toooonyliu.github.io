// Only a tap on the microphone starts the browser's recognition service.
// No MediaRecorder, audio storage, background restart or automatic submit.
(() => {
  'use strict'
  let active = null
  const mounted = new WeakSet()
  const fallback = '可用键盘上的麦克风听写，或直接打字。'
  const startLabel = '中文语音输入'
  const hint = '中文听写，语音可能由浏览器在线处理'
  window.voiceButton = () => `
    <span class="voice-status" role="status" aria-live="polite"></span>
    <button type="button" class="voice-cancel" hidden aria-label="取消听写，恢复原稿">取消</button>
    <button type="button" class="voice-mic" aria-label="${startLabel}" title="${hint}" aria-pressed="false">
      <svg width="21" height="21" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round" aria-hidden="true">
        <rect x="8.5" y="2" width="7" height="13" rx="3.5"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4m-3 0h6"/>
      </svg>
    </button>`

  // Teardown never dispatches input: the planner may already have selected a new date.
  window.stopVoice = () => active?.finish('', true)
  window.addEventListener('pagehide', window.stopVoice)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) window.stopVoice()
  })

  window.mountVoice = form => {
    const mic = form?.querySelector('.voice-mic')
    const field = form?.elements.request
    if (!mic || !field || mounted.has(form)) return
    mounted.add(form)
    const cancel = form.querySelector('.voice-cancel')
    const status = form.querySelector('.voice-status')
    const row = mic.closest('.send-row')
    function tell(text) {
      row.toggleAttribute('data-voice-note', !!text)
      status.textContent = text
    }
    function cleanup() {
      if (active?.form === form) window.stopVoice()
    }
    form.addEventListener('submit', cleanup, true)
    form.addEventListener('keydown', e => {
      if (e.key === 'Escape' && active?.form === form) {
        e.preventDefault()
        cancel.click()
        mic.focus()
      }
    })
    // Stop rewriting if the user starts typing or uses keyboard dictation.
    let publishing = false
    field.addEventListener('input', () => {
      if (publishing) return
      cleanup()
      tell('')
    })
    function publish(value) {
      if (field.value === value) return
      field.value = value
      publishing = true
      try { field.dispatchEvent(new Event('input', {bubbles:true})) }
      finally { publishing = false }
    }
    cancel.addEventListener('click', () => {
      if (active?.form !== form) return
      const original = active.original
      active.finish('', true)
      publish(original)
    })

    mic.addEventListener('click', () => {
      if (active?.form === form) return active.stop()
      window.stopVoice()
      const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition
      if (!Recognition || !window.isSecureContext) {
        tell('此浏览器暂不支持听写。' + fallback)
        return
      }
      if (form.querySelector('[type=submit]')?.disabled) {
        tell('等当前规划完成后再试。')
        return
      }
      const original = field.value
      const limit = field.maxLength < 0 ? Infinity : field.maxLength - original.length
      if (limit <= 0) return tell('已达到字数上限。')
      let recognition, timer, stopping = false, truncated = false
      const session = active = {form, original, finish, stop}
      function live() {
        if (session !== active) return false
        if (form.isConnected) return true
        finish('', true)
        return false
      }
      function finish(message, abort = false) {
        if (session !== active) return
        active = null
        clearTimeout(timer)
        mic.setAttribute('aria-pressed','false')
        mic.setAttribute('aria-label', startLabel)
        mic.title = hint
        cancel.hidden = true
        tell(message)
        if (abort) {
          try { recognition?.abort() } catch {}
        }
      }
      function report() {
        if (truncated) return '达到字数上限，请检查末尾。'
        return field.value === original ? '没有听清，请再试一次。' : '已填入，可编辑后发送。'
      }
      function stop() {
        if (stopping || !live()) return
        stopping = true
        tell('听写收尾中…')
        clearTimeout(timer)
        // Allow a final corrected result after stop, but do not wait indefinitely.
        timer = setTimeout(() => finish(report(), true), 1800)
        try { recognition.stop() } catch { finish(report(), true) }
      }
      function fail(reason) {
        if (!live()) return
        const denied = ['not-allowed','service-not-allowed','NotAllowedError','SecurityError'].includes(reason)
        const text = denied ? '未获麦克风或听写权限。' :
          reason === 'no-speech' ? '没有听清，请再试一次。' :
          reason === 'audio-capture' ? '麦克风不可用。' : '听写暂时不可用。'
        finish(text + fallback, true)
      }
      try {
        recognition = new Recognition()
        recognition.lang = 'zh-CN'
        recognition.interimResults = true
        recognition.continuous = false
        recognition.onstart = () => {
          if (live() && !stopping) tell('听写中，再点停止')
        }
        recognition.onresult = event => {
          if (!live()) return
          // Each event contains the complete list, including revised interim hypotheses.
          let text = ''
          for (let i = 0; i < event.results.length; i++) text += event.results[i][0].transcript
          if (!text.trim()) return
          const separator = original && !/\s$/.test(original) && limit > 1 ? ' ' : ''
          const addition = separator + text.trim()
          truncated = addition.length > limit
          const part = addition.slice(0, limit).replace(/[\uD800-\uDBFF]$/, '')
          publish(original + part)
        }
        recognition.onend = () => { if (live()) finish(report()) }
        recognition.onerror = event => fail(event.error)
        mic.title = '停止听写'
        mic.setAttribute('aria-pressed','true')
        mic.setAttribute('aria-label','停止听写')
        cancel.hidden = false
        tell('正在开启听写…')
        timer = setTimeout(stop, 60000)
        recognition.start()
      } catch (error) { fail(error.name) }
    })
  }
})()
