"use client";

import { Shuffle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { type WordScrambleData } from "@/types/puzzle";
import { scrambleWord } from "@/lib/utils/scramble";
import { EditorSectionHeader, EditorCard } from "./editor-shell";

type WordScrambleEditorProps = {
  value: WordScrambleData;
  onChange: (next: WordScrambleData) => void;
  disabled?: boolean;
};

export function WordScrambleEditor({ value, onChange, disabled = false }: WordScrambleEditorProps) {
  const handleAutoScramble = () => {
    if (!value.word) return;
    // Just to show a visual confirmation, we can use the util
    // Currently the DB only stores word and hint, scramble happens on client
    // But we might want to preview it here
    const scrambled = scrambleWord(value.word);
    alert(`Example scramble: ${scrambled}`);
  };

  return (
    <section className="space-y-5">
      <EditorSectionHeader
        icon="🔠"
        title="Word Details"
        description="Enter the word to be unscrambled and an optional hint."
        accent="rose"
      />

      <EditorCard className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="scramble-word">Target Word</Label>
          <div className="flex gap-2">
            <Input
              id="scramble-word"
              value={value.word}
              onChange={(event) => onChange({ ...value, word: event.target.value.toUpperCase() })}
              placeholder="e.g. APPLE"
              disabled={disabled}
              className="font-mono text-lg tracking-widest uppercase"
            />
            <Button
              type="button"
              variant="outline"
              onClick={handleAutoScramble}
              disabled={disabled || !value.word || value.word.length < 2}
              title="Test the scrambling logic"
            >
              <Shuffle className="size-4 mr-2" />
              Test
            </Button>
          </div>
          <p className="text-xs text-zinc-500">Only letters. Spaces and numbers are not allowed.</p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="scramble-hint">Hint (Optional)</Label>
          <Textarea
            id="scramble-hint"
            rows={2}
            value={value.hint}
            onChange={(event) => onChange({ ...value, hint: event.target.value })}
            placeholder="e.g. A red fruit that keeps the doctor away."
            disabled={disabled}
          />
        </div>
      </EditorCard>
    </section>
  );
}
