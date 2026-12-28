// Without a GPU the browser rasterizes on the CPU. Probe first: antialiasing is fixed at context creation.
const gl=document.createElement('canvas').getContext('webgl2'),info=gl?.getExtension('WEBGL_debug_renderer_info')
const gpu=gl&&info?String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)):''
export const preferAdaptive=/Radeon (Pro )?560X/i.test(gpu)
// ?gpu forces the full path on such a machine: very slow, for checking effects and reference stills only.
export const software=!/[?&]gpu\b/.test(location.search)&&/swiftshader|basic render|llvmpipe|software/i.test(gpu)
gl?.getExtension('WEBGL_lose_context')?.loseContext()
document.body.classList.toggle('lite',software)
// Phones and tablets. Their browsers stop a tab far below desktop memory: mobile Safari reloads the page when it is exceeded, and
// then again on every attempt. They take the reduced texture set from pipelines/phone.py, half-size label atlases and a capped
// pixel ratio (tests/phone_memory.py measures the budget). ?phone forces this path and ?desktop disables it.
const ua=navigator.userAgent
export const phone=!/[?&]desktop\b/.test(location.search)&&(/[?&]phone\b/.test(location.search)||/iPhone|iPad|iPod|Android|Mobile/i.test(ua)||
 /Macintosh/.test(ua)&&navigator.maxTouchPoints>1)
document.body.classList.toggle('phone',phone)
