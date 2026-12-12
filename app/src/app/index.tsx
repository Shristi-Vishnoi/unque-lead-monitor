import { useState, useEffect } from 'react';
import {io} from 'socket.io-client';
import * as Device from 'expo-device';
import { Platform, StyleSheet, FlatList, Button } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AnimatedIcon } from '@/components/animated-icon';
import { HintRow } from '@/components/hint-row';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { WebBadge } from '@/components/web-badge';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';

function getDevMenuHint() {
  if (Platform.OS === 'web') {
    return <ThemedText type="small">use browser devtools</ThemedText>;
  }
  if (Device.isDevice) {
    return (
      <ThemedText type="small">
        shake device or press <ThemedText type="code">m</ThemedText> in terminal
      </ThemedText>
    );
  }
  const shortcut = Platform.OS === 'android' ? 'cmd+m (or ctrl+m)' : 'cmd+d';
  return (
    <ThemedText type="small">
      press <ThemedText type="code">{shortcut}</ThemedText>
    </ThemedText>
  );
}
type Lead={
  id:string;
  name:string;
  email:string;
};

export default function HomeScreen() {
  
  const [leads,setLeads] = useState<Lead[]>([]);
  useEffect(() => {
    fetch('http:192.168.29.220:3000/leads')
    .then(response => response.json())
    .then(data => {
      setLeads(data);
    })
    .catch(error => {
      console.log('Error fetching leads:',error);
    });
}, []);

    useEffect(() => {
  const socket = io('http://192.168.29.220:3000');

  socket.on('connect', () => {
    console.log('Connected to backend:', socket.id);
  });

  socket.on('newLead', (lead: Lead) => {
    setLeads((previousLeads) => {
      const alreadyExists = previousLeads.some(
        (item) => item.id === lead.id
      );

      if (alreadyExists) {
        return previousLeads;
      }

      return [...previousLeads, lead];
    });
  });

  socket.on('connect_error', (error) => {
    console.log('Socket connection error:', error.message);
  });

  return () => {
    socket.off('newLead');
    socket.disconnect();
  };
}, []);
  

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <ThemedView style={styles.heroSection}>
          <AnimatedIcon />
          <ThemedText type="title" style={styles.title}>
            Lead Dashboard
          </ThemedText>
        </ThemedView>

        <ThemedText type="code" style={styles.code}>
          Real-time lead monitoring
        </ThemedText>
        <ThemedText type="code" style={styles.code}> 
        Total Leads: {leads.length}
        </ThemedText>
        <ThemedText>
  Test Count: {leads.length}
</ThemedText>
        <ThemedText type="title">
          Recent Leads
        </ThemedText>
        
        <FlatList 
        data={leads}
        renderItem={({ item }) => (
          <ThemedView>
            <ThemedText> {item.name} </ThemedText>
            <ThemedText> {item.email} </ThemedText>
          </ThemedView>
        )}
          keyExtractor={(item) => item.id}
          />
      
        <ThemedView type="backgroundElement" style={styles.stepContainer}>
          <HintRow
            title="Try editing"
            hint={<ThemedText type="code">src/app/index.tsx</ThemedText>}
          />
          <HintRow title="Dev tools" hint={getDevMenuHint()} />
          <HintRow
            title="Fresh start"
            hint={<ThemedText type="code">npm run reset-project</ThemedText>}
          />
        </ThemedView>
        <Button
  title="Add Test Lead"
  onPress={() => {
    setLeads([
      ...leads,
      {
        id: String(Date.now()),
        name: 'Priya Singh',
        email: 'priya@example.com'
      }
    ]);
  }}
/>

        {Platform.OS === 'web' && <WebBadge />}
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    flexDirection: 'row',
  },
  safeArea: {
    flex: 1,
    paddingHorizontal: Spacing.four,
    alignItems: 'center',
    gap: Spacing.three,
    paddingBottom: BottomTabInset + Spacing.three,
    maxWidth: MaxContentWidth,
  },
  heroSection: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
    paddingHorizontal: Spacing.four,
    gap: Spacing.four,
  },
  title: {
    textAlign: 'center',
  },
  code: {
    textTransform: 'uppercase',
  },
  stepContainer: {
    gap: Spacing.three,
    alignSelf: 'stretch',
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.four,
    borderRadius: Spacing.four,
  },
});
