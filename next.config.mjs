/** @type {import('next').NextConfig} */
export default {
  // Railway runs this as a Node server; `standalone` keeps the deployed image
  // to just what is imported rather than the whole node_modules tree.
  output: 'standalone',
  // Only three itself. Transpiling @react-three/* makes webpack give the
  // reconciler its own copy of React, and the reconciler then reads shared
  // internals off a different React instance than Next's client runtime —
  // which is the "ReactCurrentOwner of undefined" crash.
  transpilePackages: ['three']
}
