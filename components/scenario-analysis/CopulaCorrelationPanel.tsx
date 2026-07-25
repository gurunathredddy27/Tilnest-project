"use client";

import { useState } from "react";
import type { CorrelationMatrix } from "@/lib/ghg/scenario-analysis/calculators/monte-carlo-types";
import { RISK_VARIABLES, RISK_VARIABLE_LABELS } from "@/lib/ghg/scenario-analysis/calculators/monte-carlo-types";
import { getDefaultCorrelationMatrix } from "@/lib/ghg/scenario-analysis/calculators/copula";
import { Network } from "lucide-react";

type Props = {
  correlationMatrix?: CorrelationMatrix;
  onMatrixChange?: (matrix: CorrelationMatrix) => void;
};

function getHeatColor(value: number): string {
  if (value >= 0.7) return "bg-red-500";
  if (value >= 0.4) return "bg-orange-400";
  if (value >= 0.1) return "bg-yellow-300";
  if (value > -0.1) return "bg-gray-100";
  if (value > -0.4) return "bg-blue-200";
  if (value > -0.7) return "bg-blue-400";
  return "bg-blue-600";
}

function getHeatTextColor(value: number): string {
  return Math.abs(value) >= 0.5 ? "text-white" : "text-gray-700";
}

export default function CopulaCorrelationPanel({
  correlationMatrix: propMatrix,
  onMatrixChange,
}: Props) {
  const [matrix, setMatrix] = useState<CorrelationMatrix>(propMatrix || getDefaultCorrelationMatrix());
  const [isEditing, setIsEditing] = useState(false);
  const [editMatrix, setEditMatrix] = useState<CorrelationMatrix>(matrix);

  const saveEdits = () => {
    for (let i = 0; i < RISK_VARIABLES.length; i++) {
      editMatrix[i][i] = 1;
      for (let j = 0; j < RISK_VARIABLES.length; j++) {
        editMatrix[j][i] = editMatrix[i][j];
      }
    }
    setMatrix(editMatrix);
    setIsEditing(false);
    onMatrixChange?.(editMatrix);
  };

  const vars = RISK_VARIABLES;

  const keyPairs = [
    { i: 0, j: 1, label: "Carbon Liability x Stranded Assets" },
    { i: 0, j: 2, label: "Carbon Liability x Revenue at Risk" },
    { i: 0, j: 3, label: "Carbon Liability x Physical EAL" },
    { i: 1, j: 2, label: "Stranded Assets x Revenue at Risk" },
    { i: 3, j: 4, label: "Physical EAL x Business Interruption" },
    { i: 4, j: 5, label: "Business Interruption x Interest Rate Shock" },
  ];

  return (
    <div className="flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Network size={18} className="text-teal-600" />
          <h3 className="text-sm font-semibold text-gray-900">Gaussian Copula Correlation Matrix</h3>
        </div>
        <div className="flex items-center gap-2">
          {!isEditing && (
            <button
              onClick={() => { setEditMatrix([...matrix.map((r) => [...r])]); setIsEditing(true); }}
              className="px-2 py-1 text-xs text-gray-600 hover:bg-gray-100 rounded"
            >
              Edit
            </button>
          )}
          {isEditing && (
            <>
              <button
                onClick={() => setIsEditing(false)}
                className="px-2 py-1 text-xs text-gray-500 hover:bg-gray-100 rounded"
              >
                Cancel
              </button>
              <button
                onClick={saveEdits}
                className="px-2 py-1 text-xs bg-teal-600 text-white rounded hover:bg-teal-700"
              >
                Save
              </button>
            </>
          )}
        </div>
      </div>

      {/* Info */}
      <div className="px-3 py-2 bg-teal-50 border border-teal-100 rounded-lg text-[10px] text-teal-700">
        The Gaussian Copula applies Cholesky decomposition to generate correlated random samples.
        Higher positive correlations mean risk variables tend to move together under stress scenarios.
        Diagonal is always 1.0 (perfect self-correlation). Edit values in range [-1, 1].
      </div>

      {/* Matrix Heatmap */}
      <div className="bg-white border border-gray-200 rounded-lg overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr>
              <th className="py-2 px-3 text-[10px] text-gray-500 font-medium text-left sticky left-0 bg-gray-50 min-w-[120px]">
                Variable
              </th>
              {vars.map((v) => (
                <th
                  key={v}
                  className="py-2 px-2 text-[10px] text-gray-500 font-medium text-center"
                  style={{ writingMode: "vertical-rl", textOrientation: "mixed", height: 80 }}
                >
                  {RISK_VARIABLE_LABELS[v]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {vars.map((rowVar, i) => (
              <tr key={rowVar}>
                <td className="py-1.5 px-3 text-[10px] font-medium text-gray-700 whitespace-nowrap sticky left-0 bg-white border-r border-gray-100">
                  {RISK_VARIABLE_LABELS[rowVar]}
                </td>
                {vars.map((colVar, j) => {
                  const val = isEditing ? editMatrix[i][j] : matrix[i][j];
                  const isDiag = i === j;
                  return (
                    <td
                      key={colVar}
                      className={`py-1.5 px-2 text-center ${getHeatColor(val)} ${getHeatTextColor(val)}`}
                    >
                      {isEditing && !isDiag ? (
                        <input
                          type="number"
                          step="0.05"
                          min="-1"
                          max="1"
                          value={editMatrix[i][j]}
                          onChange={(e) => {
                            const newM = [...editMatrix.map((row) => [...row])];
                            newM[i][j] = Math.max(-1, Math.min(1, Number(e.target.value)));
                            newM[j][i] = newM[i][j];
                            setEditMatrix(newM);
                          }}
                          className="w-12 text-[10px] text-center border border-gray-300 rounded px-0.5 py-0"
                        />
                      ) : (
                        <span className="text-[10px] font-mono font-semibold">
                          {val.toFixed(2)}
                        </span>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-3 text-[10px] text-gray-500">
        <span className="font-medium">Legend:</span>
        <span className="flex items-center gap-1"><span className="w-4 h-3 bg-red-500 rounded" /> Strong positive</span>
        <span className="flex items-center gap-1"><span className="w-4 h-3 bg-orange-400 rounded" /> Moderate positive</span>
        <span className="flex items-center gap-1"><span className="w-4 h-3 bg-yellow-300 rounded" /> Weak positive</span>
        <span className="flex items-center gap-1"><span className="w-4 h-3 bg-gray-100 rounded border" /> Near zero</span>
        <span className="flex items-center gap-1"><span className="w-4 h-3 bg-blue-200 rounded" /> Weak negative</span>
        <span className="flex items-center gap-1"><span className="w-4 h-3 bg-blue-400 rounded" /> Moderate negative</span>
        <span className="flex items-center gap-1"><span className="w-4 h-3 bg-blue-600 rounded" /> Strong negative</span>
      </div>

      {/* Key Correlations */}
      <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
        <h4 className="text-xs font-semibold text-gray-700 mb-3">Key Correlations</h4>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
          {keyPairs.map(({ i, j, label }) => (
            <div key={`${i}-${j}`} className="flex items-center justify-between bg-white rounded px-3 py-2 border border-gray-100">
              <span className="text-[10px] text-gray-600">{label}</span>
              <span className="text-[10px] font-mono font-semibold text-gray-800">
                {matrix[i][j].toFixed(2)}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
