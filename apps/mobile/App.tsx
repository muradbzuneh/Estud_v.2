import React, { useState } from "react";
import { View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AppProvider } from "./src/context/AppContext";
import { HomeScreen } from "./src/screens/HomeScreen";
import { MobilePreloader } from "./src/components/MobilePreloader";

export default function App() {
  const [showPreloader, setShowPreloader] = useState(true);

  return (
    <SafeAreaProvider>
      <AppProvider>
        <View style={{ flex: 1 }}>
          <HomeScreen />
          {showPreloader && (
            <MobilePreloader onFinish={() => setShowPreloader(false)} />
          )}
        </View>
      </AppProvider>
    </SafeAreaProvider>
  );
}
