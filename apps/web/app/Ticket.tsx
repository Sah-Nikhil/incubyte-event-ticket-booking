type TicketProps = {
  name?: string
  venue?: string
  startsAt?: string
  code?: string
  tickets?: number
}

export default function Ticket(_props: TicketProps) {
  return <button type="button">Flip ticket</button>
}
