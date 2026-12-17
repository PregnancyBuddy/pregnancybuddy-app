/** Tijdlijn-tab van de zwangere vrouw (V03): tijdelijk, komt in functie 3. Met de chatbotknop. */
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { ChatbotKnop } from '@/components/ChatbotKnop';
import { PlaceholderScherm } from '@/components/placeholder-scherm';

export default function TijdlijnTab() {
  const { t } = useTranslation();
  return (
    <View style={styles.scherm}>
      <PlaceholderScherm titel={t('home.pagina.tijdlijn')} uitleg={t('home.komtIn', { functie: 3 })} />
      <ChatbotKnop />
    </View>
  );
}

const styles = StyleSheet.create({
  scherm: {
    flex: 1,
  },
});
