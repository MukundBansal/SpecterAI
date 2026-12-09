import { useParams } from "react-router-dom";
import { useLanguage } from "../context/LanguageContext";

export default function Space() {
  const { id } = useParams();
  const { dict } = useLanguage();
  return (
    <div className="page">
      <h1>{dict.space.title} {id}</h1>
      <p className="placeholder-note">{dict.space.desc}</p>
    </div>
  );
}
