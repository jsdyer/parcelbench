// Selected Canada Post tracking scan events, reviewed 23 December 2026.
// A scan's category alone is insufficient. Both 1701 and 1703 are TO_RETAIL.
export const pickupEvents = [
  {
    label:'Notice card left', codes:['1435','1436','1437','1438','1479','1488'],
    advice:'A notice gives pickup instructions. The parcel may still be on its way. Check the time on the card and look for a later availability update before leaving.'
  },
  {
    label:'On the way to a post office', codes:['1703'],
    advice:'The parcel is heading to the outlet. Wait for a scan confirming it is available there.'
  },
  {
    label:'Available at a post office', codes:['1701'],
    advice:'This scan confirms the parcel was ready at the listed post office. Check for newer updates and confirm the branch and its hours before you go.'
  },
  {
    label:'Available for pickup', codes:['1407','2407'],
    advice:'Pickup is available. Check the location and instructions in official tracking. This scan alone does not identify the pickup point.'
  },
  {
    label:'On the way to a parcel locker', codes:['1705'],
    advice:'Wait for a locker delivery update and access instructions.'
  },
  {
    label:'Delivered to a parcel locker', codes:['1405'],
    advice:'Check the locker access instructions in your delivery notification.'
  },
  {
    label:'Mailbox or locker delivery', codes:['1441','1442'],
    advice:'Check the community mailbox or parcel locker named in the delivery instructions.'
  },
  {
    label:'Locker pickup expired', codes:['629'],
    advice:'Check for new post office pickup details before making a trip.'
  },
  {
    label:'Locker delivery unsuccessful', codes:['630','700'],
    advice:'The carrier could not deliver to the locker. Wait for an update with post office pickup details.'
  }
];

export function scanAdvice(code, events = pickupEvents) {
  const event = events.find(row => row.codes.includes(code));
  if (!event) return 'Check the latest update in official tracking. This guide covers selected pickup and locker scans.';
  return event.advice + ' Scan ' + (event.codes.length === 1 ? 'code ' : 'codes ') + event.codes.join(', ') + '.';
}
