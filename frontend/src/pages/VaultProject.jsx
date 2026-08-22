import { useParams } from "react-router-dom";

export default function VaultProject() {
  const { id } = useParams();
  return (
    <div className="page">
      <h1>Project {id}</h1>
      <p className="placeholder-note">Document list. Contract Intelligence / Review Table results live here.</p>
    </div>
  );
}
