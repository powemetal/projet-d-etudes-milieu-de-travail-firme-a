export default function PiedDePage() {
  const annee = new Date().getFullYear();

  return (
    <footer className="bg-SP1 px-4 py-8 text-center text-sm text-blanc">
      <p>© Studio Pirouette {annee}</p>
    </footer>
  );
}
