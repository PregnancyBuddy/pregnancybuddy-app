/** Stuurt het openen van de app door naar het welkomscherm. */
import { Redirect } from 'expo-router';

export default function Start() {
  return <Redirect href="/welkom" />;
}
