# Event ticket booking

Users book tickets for upcoming events. Each booking belongs to the user who made it.

## Language

**Admin**:
A user who can create, edit and delete **events** and add seats. Only the owner of a **booking** can cancel it, even when an admin manages the event.

**Event**:
A scheduled activity at a venue with a ticket price and a number of **seats available**.

**Event code**:
A unique code for an **event**, distinct from its ID.

**Seats available**:
The number of tickets users can still book for an **event**.
_Avoid_: Total capacity

**Booking**:
A record of one user's tickets for one **event**. Its status is confirmed or cancelled.
_Avoid_: Order, reservation

**Total price**:
The ticket price at the time of a **booking** multiplied by the number of tickets booked.

**Cancellation**:
The owner's reversal of a confirmed **booking** before the **event** starts. It returns the booked tickets to the **seats available**.
