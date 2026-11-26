// Garde uniquement les champs autorisés (et présents) d'un objet

const pick = (source, keys) => {
  const result = {};

  keys.forEach((key) => {
    if (source[key] !== undefined) {
      result[key] = source[key];
    }
  });

  return result;
};

export default pick;