import { useParams } from "react-router-dom";

export default function Space() {
  const { id } = useParams();
  return (
    <div className="page">
      <h1>Shared Space {id}</h1>
      <p className="placeholder-note">Lightweight multi-user workspace view.</p>
    </div>
  );
}
