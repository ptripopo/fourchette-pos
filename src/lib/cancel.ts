import type { Dish, KitchenTicket, OrderLine, TicketStatus } from '../types.ts'

// reason : ce que la caisse affiche à la place du bouton ; null quand il n'y a rien à dire.
export type CancelState = { cancellable: true } | { cancellable: false; reason: string | null }

const STARTED: Record<Exclude<TicketStatus, 'todo'>, string> = {
  'in-progress': 'En préparation · annulation impossible',
  ready: 'Prêt en cuisine · annulation impossible',
  served: 'Servi · annulation impossible',
}

const YES: CancelState = { cancellable: true }

// L'API a le dernier mot (elle refuse un plat déjà commencé) ; ici, on évite seulement de proposer un bouton
// qu'elle refuserait. Dans le doute (état de la cuisine inconnu), pas de bouton.
export function cancelState(
  line: OrderLine,
  menu: Dish[],
  kitchen: { tickets: KitchenTicket[] | null; error: string | null },
): CancelState {
  if (line.status === 'cancelled') return { cancellable: false, reason: null }
  if (line.status === 'draft') return YES
  // Le bar n'a pas de suivi : une boisson envoyée reste annulable.
  if (menu.find((dish) => dish.id === line.dishId)?.category === 'drink') return YES
  if (kitchen.error !== null) return { cancellable: false, reason: 'État de la cuisine indisponible' }
  if (kitchen.tickets === null) return { cancellable: false, reason: null }
  const ticket = kitchen.tickets.find((candidate) => candidate.lines.some((ticketLine) => ticketLine.id === line.id))
  // Un ticket servi ne figure plus dans la liste de la cuisine.
  const status = ticket?.status ?? 'served'
  return status === 'todo' ? YES : { cancellable: false, reason: STARTED[status] }
}
