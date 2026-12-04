import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server"

const estRoutePrivee = createRouteMatcher([
  "/compte(.*)",
  "/espace-client(.*)",
  "/panier(.*)",
  "/confirmation(.*)",
  "/admin(.*)",
  "/prof(.*)",
])

export default clerkMiddleware(async (auth, requete) => {
  if (estRoutePrivee(requete)) {
    await auth.protect()
  }
})

export const config = {
  matcher: [
    // Ignore les fichiers internes de Next.js et les ressources statiques.
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
}
