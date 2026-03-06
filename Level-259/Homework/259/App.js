// import React from 'react';
// import { Button, Alert, Platform } from 'react-native';

// export default function App() {

//   const checkOS = () => {
//     if (Platform.OS === 'ios') {
//       Alert.alert('ios-ია');
//     }

//     if (Platform.OS === 'android') {
//       Alert.alert('ანდროიდია');
//     }
//   };

//   return <Button title="შეამოწმე" onPress={checkOS} />;
// }









// import React from 'react';
// import { View } from 'react-native';
// import MyText from './Text/MyText';

// export default function App() {
//   return (
//     <View>
//       <MyText />
//     </View>
//   );
// }


















// import React from 'react';
// import { View, Text, StyleSheet, Platform } from 'react-native';

// export default function App() {
//   return (
//     <View style={styles.container}>
//       <Text style={styles.text}>Hello</Text>
//     </View>
//   );
// }

// const styles = StyleSheet.create({
//   container: {
//     marginTop: 50,
//     alignItems: 'center',
//   },

//   text: {
//     fontSize: 20,
//     ...Platform.select({
//       ios: {
//         color: 'blue',
//         fontFamily: 'serif',
//       },
//       android: {
//         color: 'green',
//         fontFamily: 'monospace',
//       },
//       default: {
//         color: 'black',
//       },
//     }),
//   },
// });








// import React, { useEffect, useState } from 'react';
// import { View, Text, AppState } from 'react-native';

// export default function App() {
//   const [appState, setAppState] = useState(AppState.currentState);

//   useEffect(() => {
//     const subscription = AppState.addEventListener('change', nextAppState => {
//       setAppState(nextAppState);
//     });

//     return () => {
//       subscription.remove();
//     };
//   }, []);

//   return (
//     <View>
//       <Text>ამჭამინდელი აპის მდგომარეობა: {appState}</Text>
//     </View>
//   );
// }

















// import React from 'react';
// import { Text, View } from 'react-native';
// import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';

// function MyComponent() {
//   const insets = useSafeAreaInsets();

//   return (
//     <View style={{ paddingTop: insets.top }}>
//       <Text>Safe Area</Text>
//     </View>
//   );
// }

// export default function App() {
//   return (
//     <SafeAreaProvider>
//       <MyComponent />
//     </SafeAreaProvider>
//   );
// }