
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { testSupabaseConnection } from '../lib/connection-test';

export default function ConnectionTestScreen() {
  const [result, setResult] = useState('Testing connection...');

  useEffect(() => {
    testSupabaseConnection().then((response) => {
      setResult(response.message);
    });
  }, []);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>REZARK CAMPUS</Text>
      <ActivityIndicator color="#42AFFF" size="large" />
      <Text style={styles.result}>{result}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#080F20',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 25,
  },
  title: {
    color: '#42AFFF',
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 35,
  },
  result: {
    color: '#FFFFFF',
    fontSize: 15,
    textAlign: 'center',
    marginTop: 25,
  },
});
