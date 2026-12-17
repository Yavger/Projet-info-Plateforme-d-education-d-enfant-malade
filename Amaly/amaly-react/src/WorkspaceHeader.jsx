import React from "react";
import "./workspace-brand.css";

export default function WorkspaceHeader({ pages, page, navigate, brandIcon = "/illustrations/amaly-star.svg", children, student=false }) {
  return <header className={student?"workspace-header":undefined}><div className="shell">
    <a href="#home" className="brand" onClick={event => {
      event.preventDefault();
      navigate("home");
    }}>
      {student?<><img src={brandIcon} width="36" height="36" alt=""/>
      <span className="brand-words" dir="ltr">
        <strong>AMALY <small lang="ar">أملي</small></strong>
      </span></>:<><img src={brandIcon} width="33" height="33" alt=""/> AMALY <small>أملي</small></>}
    </a>
    <nav aria-label="Navigation principale">{pages.map(([id, label]) => {
      const active = page === id || page === "books" && id === "library";
      return <button key={id} data-page={id} className={active ? "active" : ""}
        aria-current={active ? "page" : undefined} onClick={() => navigate(id)}>{label}</button>;
    })}</nav>
    {children}
  </div></header>;
}
