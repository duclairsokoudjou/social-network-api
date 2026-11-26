
// Vrai si l'utilisateur fait partie des organisateurs
export const isOrganizer = (event, userId) => event.organizers
  .some((id) => String(id) === String(userId));

// Vrai si l'utilisateur est participant OU organisateur
export const isParticipant = (event, userId) => isOrganizer(event, userId)
  || event.participants.some((id) => String(id) === String(userId));