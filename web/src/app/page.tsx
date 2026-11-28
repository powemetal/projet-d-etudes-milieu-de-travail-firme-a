import Image from "next/image";
import Link from "next/link";

import { nouvelles } from "@/lib/nouvelles";

export default function Accueil() {
  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:py-16">
      <section
        aria-labelledby="titre-nouvelles"
        className="grid overflow-hidden rounded-[var(--rayon-carte)] md:grid-cols-2"
      >
        <div className="bg-SP1 px-6 py-10 sm:px-12 sm:py-14">
          <h1 id="titre-nouvelles" className="sr-only">
            Nouvelles
          </h1>
          {nouvelles.map((nouvelle, index) => (
            <article key={nouvelle.id}>
              {index > 0 && (
                <hr className="my-10 rounded-full border-t-4 border-SP2" />
              )}
              <h2 className="texte-titre-2 text-SP4">{nouvelle.titre}</h2>
              <div className="mt-4 space-y-6">
                {nouvelle.paragraphes.map((paragraphe) => (
                  <p key={paragraphe} className="texte-corps-italique text-SP3">
                    {paragraphe}
                  </p>
                ))}
              </div>
            </article>
          ))}
        </div>
        <div className="relative min-h-72">
          <Image
            src="/images/accueil/nouvelles.jpeg"
            alt="Des enfants souriants dansent ensemble dans un studio de danse."
            fill
            sizes="(min-width: 768px) 50vw, 100vw"
            className="object-cover"
          />
        </div>
      </section>

      <div className="mt-12 flex md:justify-end">
        <Link
          href="/cours"
          className="texte-titre-1 w-full rounded-[var(--rayon-bouton)] bg-SP5 px-12 py-4 text-center text-SP3 transition-colors hover:text-SP4 md:w-auto md:max-w-[16rem]"
        >
          Voir les cours
        </Link>
      </div>
    </div>
  );
}
