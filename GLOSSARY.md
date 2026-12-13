# Turnstile

Users book tickets for upcoming events. Each booking belongs to the user who made it.

## Language

**Admin**:
A user who can create, edit and delete **events** and add seats. Only the owner of a **booking** can cancel it, even when an admin manages the event.

**Event**:
A scheduled activity at a venue with a ticket price and a number of **seats available**.

**Event code**:
A unique code for an **event**, distinct from its ID.

**Capacity**:
The total number of seats offered for an **event**, including seats already booked.

**Seats available**:
The portion of **capacity** that confirmed bookings have not claimed. Seats can remain available after online booking closes.
_Avoid_: Total capacity

**Booking cutoff**:
The instant online booking closes, 30 minutes before the **event** starts.

**Cancellation cutoff**:
The instant owners can no longer cancel, one hour before the **event** starts.

**Booking**:
A record of one user's tickets for one **event**. Its status is confirmed or cancelled.
_Avoid_: Order, reservation

**Total price**:
The ticket price at the time of a **booking** multiplied by the number of tickets booked.

**Cancellation**:
The owner's reversal of an entire confirmed **booking** before the **cancellation cutoff**. It returns every booked ticket to the **seats available**.
