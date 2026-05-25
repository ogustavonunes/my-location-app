import { useState, useEffect } from "react";
import { FlatList, StyleSheet, View, Alert } from "react-native";
import {
  Appbar,
  Button,
  List,
  PaperProvider,
  Switch,
  Text,
  MD3LightTheme as DefaultTheme,
} from "react-native-paper";
import myColors from "./assets/colors.json";
import myColorsDark from "./assets/colorsDark.json";

// Importações das bibliotecas exigidas no exercício
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import * as SQLite from 'expo-sqlite';

// Inicializa o banco de dados SQLite
const db = SQLite.openDatabaseSync('locations.db');

export default function App() {
  const [isSwitchOn, setIsSwitchOn] = useState(false); // variável para controle do darkMode
  const [isLoading, setIsLoading] = useState(false); // variável para controle do loading do button
  const [locations, setLocations] = useState([]); // variável para armazenar as localizações (alterado para array vazio)

  // Carrega tema default da lib RN PAPER com customização das cores.
  const [theme, setTheme] = useState({
    ...DefaultTheme,
    myOwnProperty: true,
    colors: myColors.colors,
  });

  // Cria a tabela no banco de dados caso ela não exista
  const setupDatabase = () => {
    db.execSync(
      'CREATE TABLE IF NOT EXISTS locations (id INTEGER PRIMARY KEY AUTOINCREMENT, latitude REAL, longitude REAL);'
    );
  };

  // load darkMode from AsyncStorage
  async function loadDarkMode() {
    try {
      const value = await AsyncStorage.getItem('@dark_mode');
      if (value !== null) {
        setIsSwitchOn(JSON.parse(value));
      }
    } catch (e) {
      console.error("Erro ao carregar o tema:", e);
    }
  }

  // darkMode switch event
  async function onToggleSwitch() {
    const newValue = !isSwitchOn;
    setIsSwitchOn(newValue); // Atualiza a interface
    try {
      // Salva a preferência usando Async Storage
      await AsyncStorage.setItem('@dark_mode', JSON.stringify(newValue));
    } catch (e) {
      console.error("Erro ao salvar o tema:", e);
    }
  }

  // get location (botão capturar localização)
  async function getLocation() {
    setIsLoading(true);

    try {
      // Solicita as permissões de localização
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permissão negada', 'O App precisa de acesso à localização.');
        setIsLoading(false);
        return;
      }

      // Captura a localização atual do dispositivo
      let location = await Location.getCurrentPositionAsync({});
      const { latitude, longitude } = location.coords;

      // Salva a nova localização capturada no banco de dados usando expo-sqlite
      db.runSync(
        'INSERT INTO locations (latitude, longitude) VALUES (?, ?)',
        [latitude, longitude]
      );

      // Atualiza a lista na tela lendo do banco novamente
      loadLocations();
    } catch (error) {
      console.error("Erro ao capturar localização:", error);
    } finally {
      setIsLoading(false);
    }
  }

  // load locations from db sqlite - faz a leitura das localizações salvas no banco de dados
  async function loadLocations() {
    setIsLoading(true);
    try {
      // Busca todas as localizações ordenando das mais recentes para as mais antigas
      const allRows = db.getAllSync('SELECT * FROM locations ORDER BY id DESC');
      setLocations(allRows);
    } catch (error) {
      console.error("Erro ao carregar localizações:", error);
    } finally {
      setIsLoading(false);
    }
  }

  // Use Effect para criar o banco, carregar o darkMode e as localizações salvas
  // É executado apenas uma vez, quando o componente é montado
  useEffect(() => {
    setupDatabase();
    loadDarkMode();
    loadLocations();
  }, []);

  // Efetiva a alteração do tema dark/light quando a variável isSwitchOn é alterada
  // É executado sempre que a variável isSwitchOn é alterada
  useEffect(() => {
    if (isSwitchOn) {
      setTheme({ ...theme, colors: myColorsDark.colors });
    } else {
      setTheme({ ...theme, colors: myColors.colors });
    }
  }, [isSwitchOn]);

  return (
    <PaperProvider theme={theme}>
      <Appbar.Header>
        <Appbar.Content title="My Location BASE" />
      </Appbar.Header>
      <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
        <View style={styles.containerDarkMode}>
          <Text>Dark Mode</Text>
          <Switch value={isSwitchOn} onValueChange={onToggleSwitch} />
        </View>
        <Button
          style={styles.containerButton}
          icon="map"
          mode="contained"
          loading={isLoading}
          onPress={() => getLocation()}
        >
          Capturar localização
        </Button>

        <FlatList
          style={styles.containerList}
          data={locations}
          keyExtractor={(item) => item.id.toString()}
          renderItem={({ item }) => (
            <List.Item
              title={`Localização ${item.id}`}
              description={`Latitude: ${item.latitude} | Longitude: ${item.longitude}`}
            ></List.Item>
          )}
        ></FlatList>
      </View>
    </PaperProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
  },
  containerDarkMode: {
    margin: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  containerButton: {
    margin: 10,
  },
  containerList: {
    margin: 10,
    flex: 1,
  },
});