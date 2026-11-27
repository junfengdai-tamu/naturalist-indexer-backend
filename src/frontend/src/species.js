// Formats passages from backend into species for frontend
// Not needed if the backend returns species instead
export function getSpecies(passages) {
  const taxonMap = new Map();
  for (const passage of passages) {
    if (!taxonMap.has(passage.taxon_id)) {
      taxonMap.set(passage.taxon_id, {
        taxonId: passage.taxon_id,
        commonName: passage.common_name,
        scientificName: passage.scientific_name,
        className: passage.class,
        family: passage.family,
        passages: [],
      });
    }
    taxonMap.get(passage.taxon_id).passages.push(passage);
  }
  return [...taxonMap.values()];
}

// Since species row shows name already, remove name from passage
export function getPassageBody(passage) {
  const header = passage.common_name
    ? `${passage.common_name} (${passage.scientific_name}).`
    : `${passage.scientific_name}.`;
  const text = passage.text.startsWith(header)
    ? passage.text.slice(header.length)
    : passage.text;
  return text.trim();
}

// Changes scientific class name to common name
const CLASSES = { Amphibia: "Amphibian", Reptilia: "Reptile" };
export function getTaxonLabel(species) {
  const className = CLASSES[species.className] || species.className;
  return [className, species.family].filter(Boolean).join(" · ");
}
