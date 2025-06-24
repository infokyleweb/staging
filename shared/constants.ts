// Violations prédéfinies basées sur la Charte canadienne des droits et libertés
export const VIOLATION_TYPES = [
  {
    id: "droit_avocat",
    label: "Violation du droit à l'avocat",
    description: "Article 10(b) de la Charte - Droit de retenir et d'instruire un avocat"
  },
  {
    id: "droit_silence",
    label: "Violation du droit au silence",
    description: "Article 7 de la Charte - Droit de garder le silence"
  },
  {
    id: "motifs_arrestation",
    label: "Pas informé des motifs de l'arrestation",
    description: "Article 10(a) de la Charte - Droit d'être informé des motifs"
  },
  {
    id: "fouille_abusive",
    label: "Fouille ou perquisition abusive",
    description: "Article 8 de la Charte - Protection contre les fouilles abusives"
  },
  {
    id: "detention_arbitraire",
    label: "Détention arbitraire",
    description: "Article 9 de la Charte - Protection contre la détention arbitraire"
  },
  {
    id: "delai_deraisonnable",
    label: "Délai déraisonnable",
    description: "Article 11(b) de la Charte - Jugement dans un délai raisonnable"
  },
  {
    id: "force_excessive",
    label: "Usage excessif de la force",
    description: "Article 7 de la Charte - Droit à la sécurité de la personne"
  },
  {
    id: "preuve_illegale",
    label: "Obtention illégale de preuves",
    description: "Article 24(2) de la Charte - Exclusion de preuves obtenues illégalement"
  },
  {
    id: "miranda_incomplet",
    label: "Mise en garde incomplète ou inadéquate",
    description: "Obligation d'informer des droits constitutionnels"
  },
  {
    id: "profilage",
    label: "Profilage racial ou discrimination",
    description: "Article 15 de la Charte - Droit à l'égalité"
  }
];

// Commentaires prédéfinis basés sur l'expérience judiciaire
export const PREDEFINED_COMMENTS = [
  {
    category: "Crédibilité",
    comments: [
      "Le juge ne croit pas l'agent de la paix",
      "L'agent se contredit sur plusieurs éléments",
      "Témoignage incohérent de l'agent",
      "Version des faits peu convaincante",
      "Démenti par la preuve vidéo"
    ]
  },
  {
    category: "Procédure",
    comments: [
      "Non-respect de la procédure policière",
      "Enquête bâclée ou incomplète",
      "Violation des droits constitutionnels",
      "Erreur dans la collecte de preuves",
      "Manquements aux obligations légales"
    ]
  },
  {
    category: "Comportement",
    comments: [
      "Attitude agressive ou intimidante",
      "Manque de professionnalisme",
      "Usage excessif de la force",
      "Comportement discriminatoire",
      "Abus de pouvoir manifeste"
    ]
  },
  {
    category: "Témoignage",
    comments: [
      "Témoignage évasif sous contre-interrogatoire",
      "Incapable de justifier ses actions",
      "Mémoire défaillante sur des éléments clés",
      "Contredit par d'autres témoins",
      "Notes policières incomplètes ou tardives"
    ]
  },
  {
    category: "Résultat",
    comments: [
      "Acquittement suite aux irrégularités",
      "Preuves exclues par le juge",
      "Arrêt des procédures ordonné",
      "Réduction des accusations",
      "Blâme judiciaire de la conduite policière"
    ]
  }
];

export const COMMENT_SEVERITIES = [
  { value: "low", label: "Faible", color: "text-blue-600" },
  { value: "medium", label: "Modéré", color: "text-yellow-600" },
  { value: "high", label: "Élevé", color: "text-orange-600" },
  { value: "critical", label: "Critique", color: "text-red-600" }
];