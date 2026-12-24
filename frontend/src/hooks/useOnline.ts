/** Is er een netwerk? Zolang we het niet weten, gaan we uit van ja. */
import { useNetworkState } from 'expo-network';

export function useOnline(): boolean {
  return useNetworkState().isConnected !== false;
}
