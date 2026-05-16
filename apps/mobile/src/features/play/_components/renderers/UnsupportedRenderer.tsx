import { ScrollView, Text, View } from "react-native";
import { KIDS_COLORS } from "../../../../theme/colors";
import { rendererStyles } from "./rendererStyles";

type UnsupportedRendererProps = {
  puzzle: { type: string; data: unknown };
};

export function UnsupportedRenderer({ puzzle }: UnsupportedRendererProps) {
  return (
    <View style={rendererStyles.mainRow}>
      <View style={{ flex: 1, padding: 24, alignItems: "center", justifyContent: "center" }}>
        <Text style={{ fontSize: 40, marginBottom: 12 }}>??</Text>
        <Text style={rendererStyles.questionText}>Puzzle type: {puzzle.type}</Text>
        <Text style={{ color: KIDS_COLORS.textSecondary, marginTop: 8, textAlign: "center" }}>
          This puzzle type renderer is not yet implemented. Data preview:
        </Text>
        <ScrollView style={{ maxHeight: 200, marginTop: 12, width: "100%" }}>
          <Text style={{ color: KIDS_COLORS.textSecondary, fontSize: 11, fontFamily: "monospace" }}>
            {JSON.stringify(puzzle.data, null, 2)}
          </Text>
        </ScrollView>
      </View>
    </View>
  );
}

