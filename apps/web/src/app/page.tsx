import { redirect } from 'next/navigation';

export default function Home() {
  // The tableau de bord answers the question the app exists for — what do
  // my véhicules need? — before the list of what I own.
  redirect('/tableau-de-bord');
}
