// Without a GPU the browser rasterizes on the CPU. Probe first: antialiasing is fixed at context creation.
const gl=document.createElement('canvas').getContext('webgl2'),info=gl?.getExtension('WEBGL_debug_renderer_info')
export const software=/swiftshader|basic render|llvmpipe|software/i.test(gl&&info?String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)):'')
gl?.getExtension('WEBGL_lose_context')?.loseContext()
document.body.classList.toggle('lite',software)
