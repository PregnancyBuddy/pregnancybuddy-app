/** Dashboard van de beheerder, zoals in het prototype: banner, "Wacht op jou", kerncijfers, grafieken en recente activiteit. */
import { Flag, Heart, ShieldCheck, Users } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { BeheerPagina, StatCard } from '@/components/beheer';
import { DashboardBanner } from '@/components/beheer/dashboard/DashboardBanner';
import { LijnGrafiek } from '@/components/beheer/dashboard/LijnGrafiek';
import { RecenteActiviteit } from '@/components/beheer/dashboard/RecenteActiviteit';
import { SoortHulpDonut } from '@/components/beheer/dashboard/SoortHulpDonut';
import { WachtOpJou } from '@/components/beheer/dashboard/WachtOpJou';
import { afstanden } from '@/constants/theme';
import { useAuth } from '@/hooks/useAuth';
import { useBeheer } from '@/hooks/useBeheer';
import type { BeheerData } from '@/services/beheerder';
import { telDashboard, wachtOpJou } from '@/utils/beheerDashboard';

export default function DashboardScherm() {
  const { data } = useBeheer();

  return <BeheerPagina>{data ? <DashboardInhoud data={data} /> : null}</BeheerPagina>;
}

function DashboardInhoud({ data }: { data: BeheerData }) {
  const { voornaam } = useAuth();
  const { statistieken, activiteit } = data;
  const tellers = telDashboard(data);

  return (
    <>
      <View style={styles.rij}>
        <View style={styles.banner}>
          <DashboardBanner voornaam={voornaam} wachtend={tellers.wachtendeBuddys} />
        </View>
        <View style={styles.wacht}>
          <WachtOpJou items={wachtOpJou(data)} />
        </View>
      </View>

      <View style={styles.rij}>
        <StatCard
          titel="Actieve mama's"
          waarde={statistieken.actieveMamas}
          icoon={Users}
          kleur="paars"
          extra={{ tekst: `+${statistieken.nieuweMamasDezeMaand} deze maand`, soort: 'goed' }}
        />
        <StatCard
          titel="Erkende buddy's"
          waarde={statistieken.erkendeBuddys}
          icoon={ShieldCheck}
          kleur="groen"
          extra={{ tekst: `+${statistieken.nieuweBuddysDezeMaand} deze maand`, soort: 'goed' }}
        />
        <StatCard
          titel="Open hulpaanvragen"
          waarde={tellers.openAanvragen}
          icoon={Heart}
          kleur="roze"
          extra={{ tekst: `${tellers.zonderBuddy} zonder buddy`, soort: 'aandacht' }}
        />
        <StatCard
          titel="Open meldingen"
          waarde={tellers.openMeldingen}
          icoon={Flag}
          kleur="oranje"
          extra={{ tekst: `${tellers.dringendeMeldingen} dringend`, soort: 'aandacht' }}
        />
      </View>

      <View style={styles.rij}>
        <View style={styles.grafiek}>
          <LijnGrafiek titel="Hulpaanvragen per week" punten={statistieken.aanvragenPerWeek} />
        </View>
        <View style={styles.donut}>
          <SoortHulpDonut verdeling={statistieken.soortHulp} />
        </View>
      </View>

      <RecenteActiviteit activiteit={activiteit} />
    </>
  );
}

const styles = StyleSheet.create({
  // Naast elkaar als er plaats is, anders onder elkaar.
  rij: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: afstanden.lg,
  },
  banner: {
    flexGrow: 2,
    flexShrink: 1,
    flexBasis: 440,
    maxWidth: '100%',
  },
  wacht: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 240,
    maxWidth: '100%',
  },
  grafiek: {
    flexGrow: 2,
    flexShrink: 1,
    flexBasis: 440,
    maxWidth: '100%',
  },
  donut: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 270,
    maxWidth: '100%',
  },
});
