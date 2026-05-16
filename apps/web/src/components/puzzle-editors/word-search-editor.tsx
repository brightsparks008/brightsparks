"use client";

import { Plus, Trash2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { type WordSearchData } from "@/types/puzzle";
import { generateWordSearchGrid } from "@/lib/utils/wordSearch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import {
  EditorSectionHeader,
  EditorCard,
  addButtonClass,
  deleteButtonClass,
} from "./editor-shell";

type WordSearchEditorProps = {
  value: WordSearchData;
  onChange: (next: WordSearchData) => void;
  disabled?: boolean;
};

export function WordSearchEditor({ value, onChange, disabled = false }: WordSearchEditorProps) {
  const placeableWordCount = value.words
    .map((word) => word.toUpperCase().replace(/[^A-Z]/g, ""))
    .filter((word) => word.length >= 2 && word.length <= value.gridSize).length;

  const handleGenerateGrid = () => {
    const normalizedWords = value.words
      .map((word) => word.toUpperCase().replace(/[^A-Z]/g, ""))
      .filter((word) => word.length >= 2);
    const placeableWords = normalizedWords.filter((word) => word.length <= value.gridSize);
    if (placeableWords.length < 2) {
      onChange({ ...value, words: placeableWords, grid: [] });
      return;
    }

    const grid = generateWordSearchGrid(placeableWords, value.gridSize);
    onChange({ ...value, words: placeableWords, grid });
  };

  return (
    <section className="space-y-5">
      <EditorSectionHeader
        icon="🔍"
        title="Add Words"
        description="Add words and generate the search grid."
        accent="indigo"
      />

      <EditorCard className="space-y-4">
        <div className="flex items-center justify-between">
          <Label>Grid Size</Label>
          <Select
            value={value.gridSize.toString()}
            onValueChange={(val) => onChange({ ...value, gridSize: parseInt(val, 10), grid: [] })}
            disabled={disabled}
          >
            <SelectTrigger className="w-[120px]">
              <SelectValue placeholder="Size" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="8">8 x 8</SelectItem>
              <SelectItem value="10">10 x 10</SelectItem>
              <SelectItem value="12">12 x 12</SelectItem>
              <SelectItem value="15">15 x 15</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <Label>Hidden Words ({value.words.length})</Label>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={disabled || value.words.length >= 12}
              className={addButtonClass()}
              onClick={() => onChange({ ...value, words: [...value.words, ""], grid: [] })}
            >
              <Plus className="size-4" />
              Add Word
            </Button>
          </div>

          <div className="space-y-2">
            {value.words.map((word, index) => (
              <div key={index} className="flex items-center gap-2">
                <Input
                  value={word}
                  onChange={(event) => {
                    const newWords = [...value.words];
                    newWords[index] = event.target.value.toUpperCase();
                    onChange({ ...value, words: newWords, grid: [] });
                  }}
                  placeholder={`Word ${index + 1}`}
                  disabled={disabled}
                  className="font-mono tracking-widest uppercase"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  disabled={disabled || value.words.length <= 2}
                  className={deleteButtonClass()}
                  onClick={() => {
                    const newWords = value.words.filter((_, i) => i !== index);
                    onChange({ ...value, words: newWords, grid: [] });
                  }}
                >
                  <Trash2 className="size-4" />
                </Button>
              </div>
            ))}
          </div>
        </div>
      </EditorCard>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <Label className="text-sm font-semibold text-zinc-800">Generated Grid</Label>
          <Button
            type="button"
            size="sm"
            onClick={handleGenerateGrid}
            disabled={disabled || placeableWordCount < 2}
            className="bg-indigo-500 text-white hover:bg-indigo-600"
          >
            <RefreshCw className="size-4 mr-2" />
            {value.grid.length > 0 ? "Regenerate Grid" : "Generate Grid"}
          </Button>
        </div>
        <p className="text-xs text-zinc-500">
          Only words that fit the current grid size are included in generated puzzles.
        </p>

        {value.grid.length > 0 ? (
          <div
            className="grid gap-1 rounded-xl border-2 border-indigo-100 bg-indigo-50/60 p-4 justify-center w-fit mx-auto shadow-sm"
            style={{ gridTemplateColumns: `repeat(${value.gridSize}, minmax(0, 1fr))` }}
          >
            {value.grid.map((row, y) =>
              row.map((cell, x) => (
                <div
                  key={`${y}-${x}`}
                  className="w-8 h-8 flex items-center justify-center font-mono font-bold text-sm text-indigo-700 bg-white rounded-lg shadow-sm"
                >
                  {cell}
                </div>
              ))
            )}
          </div>
        ) : (
          <div className="rounded-xl border-2 border-dashed border-indigo-100 bg-indigo-50/40 p-8 text-center text-sm text-indigo-400">
            Click "Generate Grid" to preview the puzzle layout.
          </div>
        )}
      </div>
    </section>
  );
}
