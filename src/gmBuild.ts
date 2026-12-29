// Vite replaces this flag at build time. Standalone simulation tests use player rules.
export const gmBuild=typeof import.meta.env!=='undefined' && import.meta.env.GM_TEST===true
