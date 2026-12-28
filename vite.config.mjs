// Only an explicit local test build or the dedicated Vercel preview may include GM.
export function gmBuild(mode, env) {
  if (mode !== 'gm') return false
  if (env.VERCEL_ENV === 'preview' && env.VERCEL_GIT_COMMIT_REF === 'gm-test') return true
  if (!env.VERCEL && !env.VERCEL_ENV && !env.CI) return true
  throw new Error('GM build refused outside the dedicated test environment')
}

export default ({mode}) => ({
  define: { 'import.meta.env.GM_TEST': JSON.stringify(gmBuild(mode, process.env)) },
})
