import { test } from 'node:test'
import assert from 'node:assert/strict'
import type { Dish, KitchenTicket, LineStatus, OrderLine, TicketStatus } from '../types.ts'
import { cancelState } from './cancel.ts'

const menu: Dish[] = [
  { id: 1, name: "Soupe à l'oignon", category: 'starter', priceCents: 750 },
  { id: 15, name: 'Limonade maison', category: 'drink', priceCents: 450 },
]

function line(status: LineStatus, dishId: number, id = 1): OrderLine {
  return { id, dishId, dish: 'Plat', quantity: 1, note: null, status, dispatch: status === 'draft' ? null : 1 }
}

function ticket(status: TicketStatus, lineIds: number[]): KitchenTicket {
  return { id: 7, status, lines: lineIds.map((id) => ({ id })) }
}

function ok(tickets: KitchenTicket[]) {
  return { tickets, error: null }
}

test('a draft is always cancellable; a cancelled line shows nothing', () => {
  assert.deepEqual(cancelState(line('draft', 1), menu, { tickets: null, error: 'x' }), { cancellable: true })
  assert.deepEqual(cancelState(line('cancelled', 1), menu, ok([])), { cancellable: false, reason: null })
})

test('a sent drink stays cancellable, whatever the kitchen', () => {
  assert.deepEqual(cancelState(line('sent', 15), menu, ok([ticket('ready', [1])])), { cancellable: true })
})

test('a sent dish follows its ticket', () => {
  const at = (status: TicketStatus) => cancelState(line('sent', 1), menu, ok([ticket(status, [1])]))
  assert.deepEqual(at('todo'), { cancellable: true })
  assert.deepEqual(at('in-progress'), { cancellable: false, reason: 'En préparation · annulation impossible' })
  assert.deepEqual(at('ready'), { cancellable: false, reason: 'Prêt en cuisine · annulation impossible' })
  assert.deepEqual(cancelState(line('sent', 1), menu, ok([])), {
    cancellable: false,
    reason: 'Servi · annulation impossible',
  })
})

test('unknown kitchen state: no button', () => {
  assert.deepEqual(cancelState(line('sent', 1), menu, { tickets: null, error: null }), {
    cancellable: false,
    reason: null,
  })
  assert.deepEqual(cancelState(line('sent', 1), menu, { tickets: [ticket('todo', [1])], error: "L'API ne répond pas" }), {
    cancellable: false,
    reason: 'État de la cuisine indisponible',
  })
})

test('a dish missing from the menu is treated as a kitchen dish', () => {
  assert.deepEqual(cancelState(line('sent', 99), menu, ok([])), {
    cancellable: false,
    reason: 'Servi · annulation impossible',
  })
})
