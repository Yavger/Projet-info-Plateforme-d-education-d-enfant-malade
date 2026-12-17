import React from "react";
import "./books.css";

const sections = {
  courses: {
    title: "Mes cours",
    label: "MON PARCOURS",
    intro: "Choisis une matière pour retrouver tes chapitres et tes exercices.",
    icon: <g>
      <rect x="10" y="10" width="42" height="52" rx="5" fill="#b597fb"/>
      <path d="M18 11v50M7 21h7M7 32h7M7 43h7M7 54h7"/>
      <rect x="24" y="21" width="21" height="15" rx="2" fill="#fffdf4"/>
      <path d="M29 27h11M29 31h7"/>
      <g transform="rotate(34 54 40)">
        <rect x="49" y="17" width="10" height="35" rx="2" fill="#ffdb66"/>
        <path d="M49 25h10M54 26v25M49 52l5 11 5-11Z" fill="#fffdf4"/>
      </g>
    </g>
  },
  evaluations: {
    title: "Évaluations",
    label: "BILANS DE CHAPITRE",
    intro: "Choisis une matière pour voir ses évaluations de fin de chapitre.",
    icon: <g>
      <rect x="11" y="10" width="46" height="53" rx="5" fill="#a887fa"/>
      <rect x="16" y="15" width="36" height="43" rx="2" fill="#fffdf4"/>
      <rect x="24" y="6" width="19" height="12" rx="4" fill="#ffdb66"/>
      <path d="M22 28l3 3 5-6M22 40l3 3 5-6M35 29h10M35 41h8M22 51h10"/>
      <circle cx="53" cy="51" r="13" fill="#9fe7c7"/>
      <path d="M46 51l5 5 9-10" strokeWidth="3.5"/>
    </g>
  },
  grades: {
    title: "Mes notes",
    label: "MES RÉSULTATS",
    intro: "Consulte ton bulletin et les conseils de ton professeur.",
    icon: <g>
      <rect x="9" y="13" width="44" height="50" rx="4" fill="#a887fa"/>
      <path d="M15 7h33l12 12v38H15Z" fill="#fffdf4"/>
      <path d="M48 7v12h12" fill="#c7b0ff"/>
      <path d="M22 17h16M22 24h10"/>
      <path d="M23 48V37h7v11" fill="#b69af6"/>
      <path d="M34 48V31h7v17" fill="#ffdb66"/>
      <path d="M45 48V25h7v23" fill="#9fe7c7"/>
      <path d="M20 49h35"/>
    </g>
  }
};

export function SectionIcon({section}) {
  const {icon}=sections[section];
  return <svg aria-hidden="true" width="64" height="62" viewBox="0 0 72 68" fill="none"
      stroke="#292634" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
      {icon}
      <path d="M60 2l2.8 6.5L70 11l-7.2 2.6L60 21l-2.7-7.4L50 11l7.3-2.5Z" fill="#ffdb66"/>
    </svg>;
}

export default function StudentBanner({section,children}) {
  const {title,label,intro}=sections[section];
  return <div className="book-banner">
    <SectionIcon section={section}/>
    <div>
      <span className="eyebrow">{label}</span>
      <h1>{title}</h1>
      <p>{children || intro}</p>
    </div>
  </div>;
}
