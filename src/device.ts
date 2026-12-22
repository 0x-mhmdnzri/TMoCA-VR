// Without a GPU the browser rasterizes on the CPU. Probe first: antialiasing is fixed at context creation.
const gl=document.createElement('canvas').getContext('webgl2'),info=gl?.getExtension('WEBGL_debug_renderer_info')
const gpu=gl&&info?String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)):''
export const preferAdaptive=/Radeon (Pro )?560X/i.test(gpu)
// ?gpu forces the full path on such a machine: very slow, for checking effects and reference stills only.
export const software=!/[?&]gpu\b/.test(location.search)&&/swiftshader|basic render|llvmpipe|software/i.test(gpu)
gl?.getExtension('WEBGL_lose_context')?.loseContext()
document.body.classList.toggle('lite',software)
