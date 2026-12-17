/** Dashboard van de beheerder: banner, wat op haar of hem wacht, de kerncijfers, twee grafieken en de recente activiteit. */
import { Flag, HandHeart, UserCheck, Users } from 'lucide-react-native';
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

  return <BeheerPagina titel="Dashboard">{data ? <DashboardInhoud data={data} /> : null}</BeheerPagina>;
}

function DashboardInhoud({ data }: { data: BeheerData }) {
  const { voornaam } = useAuth();
  const { statistieken, activiteit } = data;
  const tellers = telDashboard(data);

  return (
    <>
      <DashboardBanner voornaam={voornaam} wachtend={tellers.wachtendeBuddys} />
      <WachtOpJou items={wachtOpJou(data)} />

      <View style={styles.rij}>
        <StatCard
          titel="Actieve mama's"
          waarde={statistieken.actieveMamas}
          icoon={Users}
          extra={`+${statistieken.nieuweMamasDezeMaand} deze maand`}
        />
        <StatCard titel="Erkende buddy's" waarde={statistieken.erkendeBuddys} icoon={UserCheck} />
        <StatCard
          titel="Open hulpaanvragen"
          waarde={tellers.openAanvragen}
          icoon={HandHeart}
          extra={`${tellers.zonderBuddy} zonder buddy`}
        />
        <StatCard
          titel="Open meldingen"
          waarde={tellers.openMeldingen}
          icoon={Flag}
          extra={`${tellers.dringendeMeldingen} dringend`}
        />
      </View>

      <View style={styles.rij}>
        <View style={styles.breed}>
          <LijnGrafiek titel="Hulpaanvragen per week" punten={statistieken.aanvragenPerWeek} />
        </View>
        <View style={styles.smal}>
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
  breed: {
    flexGrow: 3,
    flexShrink: 1,
    flexBasis: 440,
    maxWidth: '100%',
  },
  smal: {
    flexGrow: 2,
    flexShrink: 1,
    flexBasis: 300,
    maxWidth: '100%',
  },
});
