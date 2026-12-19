// h3 v2 dropped sendNoContent: a handler returns the empty response itself.
export const noContent = () => new Response(null, { status: 204 })
