/**
 * A visit is a return when the browser first came on an earlier day (Paris time). Browsers that came before this was
 * measured have no first day yet: what they kept from earlier visits tells they are not new.
 */
export function visitKindOf({
  firstDay,
  today,
  cameBefore,
}: {
  firstDay: string | null
  today: string
  cameBefore: boolean
}): 'visit-new' | 'visit-returning' {
  if (firstDay) return firstDay < today ? 'visit-returning' : 'visit-new'
  return cameBefore ? 'visit-returning' : 'visit-new'
}
