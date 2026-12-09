export function shareErrorMessage(message: string): string {
  if (message.includes('user_not_found')) return 'No account uses that email. Ask them to sign up first.'
  if (message.includes('cannot_share_with_self')) return "That's your own email. You already have access."
  if (message.includes('not_owner')) return 'Only the owner of this list can share it.'
  return 'Could not share the list. Please try again.'
}
