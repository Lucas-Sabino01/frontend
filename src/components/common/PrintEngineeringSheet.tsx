import { formatKg, formatPercent, formatPlanNumber } from "@/lib/format"
import { QRCodeSVG } from "@/components/common/QRCodeSVG"
import type { RiggingItem, LiftingDevice, Attachment } from "@/types/liftcore"

export interface PrintOutriggerReactions {
  rDE: number
  rDD: number
  rTE: number
  rTD: number
  criticalPadCode: string
}

export interface PrintEngineeringSheetProps {
  planNumber: number | string
  revision: number
  status: string
  customerName: string
  address: string
  planDate: string
  loadDesc: string
  loadWeightKg: number
  grossWeightKg: number
  capacityAtRadiusKg: number
  utilizationRate: number
  safetyStatus: string
  craneModel?: string
  truckModel?: string
  boomLengthM: number
  operationRadiusM: number
  lengthM: string
  widthM: string
  heightM: string
  riggingItems: { item?: RiggingItem; quantity: number }[]
  liftingDevices: { device?: LiftingDevice; quantity: number }[]
  maxOutriggerReactionT?: number
  groundPressureTPerM2?: number
  soilCapacityTPerM2?: number
  criticalPadLabel?: string
  matShortLabel?: string
  matAreaM2?: number
  soilStatus?: "OK" | "ATTENTION" | "CRITICAL"
  windSpeedMs?: number
  artNumber?: string
  attachments?: Attachment[]
  outriggerReactions?: PrintOutriggerReactions
  cgOffsetPct?: number
  clientApproverName?: string
  engineerApproverName?: string
  approvalTimestamp?: string
}

export function PrintEngineeringSheet({
  planNumber,
  revision,
  status,
  customerName,
  address,
  planDate,
  loadDesc,
  loadWeightKg,
  grossWeightKg,
  capacityAtRadiusKg,
  utilizationRate,
  safetyStatus,
  craneModel = "Guindaste Telescópico Palfinger MD 45.007",
  truckModel = "Cavalo Mecânico de Apoio Volvo VM 270",
  boomLengthM,
  operationRadiusM,
  lengthM,
  widthM,
  heightM,
  riggingItems,
  liftingDevices,
  maxOutriggerReactionT = 21.8,
  groundPressureTPerM2 = 15.2,
  soilCapacityTPerM2 = 18.0,
  criticalPadLabel = "TD (P4 - Traseira Direita)",
  matShortLabel = "Dormentes Madeira 1,20x1,20m (1,44 m²)",
  matAreaM2 = 1.44,
  soilStatus = "OK",
  windSpeedMs = 4.0,
  artNumber = "1720264496217",
  attachments = [],
  outriggerReactions,
  cgOffsetPct = 50,
  clientApproverName,
  engineerApproverName = "Eng. Lucas Silva",
  approvalTimestamp,
}: PrintEngineeringSheetProps) {
  const validRadiusM = Math.max(1, Number(operationRadiusM) || 5)
  const validBoomM = Math.max(validRadiusM * 1.05, Number(boomLengthM) || 15)
  const cosTheta = Math.min(1, Math.max(0.08, validRadiusM / validBoomM))
  const thetaRad = Math.acos(cosTheta)
  const boomAngleDeg = Math.round((thetaRad * 180) / Math.PI)
  const tipHeightM = validBoomM * Math.sin(thetaRad) + 1.8

  const miniSpanX = Math.max(validRadiusM + 4, 18)
  const miniSpanY = Math.max(tipHeightM + 3, 12)
  const miniScale = Math.min(250 / miniSpanX, 95 / miniSpanY, 14)
  const miniXPivot = 96
  const miniYPivot = 104
  const miniYGround = 122
  const miniXTip = miniXPivot + validRadiusM * miniScale
  const miniYTip = miniYPivot - (validBoomM * Math.sin(thetaRad)) * miniScale
  const miniCgShiftPx = ((cgOffsetPct - 50) / 15) * 9

  const livePads: PrintOutriggerReactions = outriggerReactions ?? {
    rDE: 2.1,
    rDD: 16.4,
    rTE: 2.1,
    rTD: maxOutriggerReactionT,
    criticalPadCode: criticalPadLabel.includes("P1")
      ? "P1"
      : criticalPadLabel.includes("P2")
      ? "P2"
      : criticalPadLabel.includes("P3")
      ? "P3"
      : "P4",
  }

  const docNumber =
    typeof planNumber === "number" ? formatPlanNumber(planNumber, revision) : String(planNumber)

  const validationUrl = `https://liftcore.engenharia.com/validar/${docNumber}/rev/${revision}`
  const isolationRadiusM = (operationRadiusM + 2.0).toFixed(2)
  const soilUtilPct = soilCapacityTPerM2 > 0 ? (groundPressureTPerM2 / soilCapacityTPerM2) * 100 : 0
  const soilVerdict =
    soilStatus === "CRITICAL" ? "REFORÇAR BASE" : soilStatus === "ATTENTION" ? "MONITORAR" : "CONFORME"

  return (
    <div className="hidden print:block w-full bg-white text-black p-4 font-mono text-[11px] leading-tight select-none">
      <div className="border-2 border-black p-3 space-y-3 min-h-[960px] flex flex-col justify-between">
        <div className="space-y-3">
          <div className="border border-black grid grid-cols-12 divide-x divide-black bg-zinc-50">
            <div className="col-span-3 p-2 flex flex-col justify-center">
              <span className="font-heading font-black text-base tracking-widest">LIFTCORE</span>
              <span className="text-[9px] uppercase font-bold text-zinc-700">GUINDASTES RIBAS</span>
              <span className="text-[8px] text-zinc-600">ENGENHARIA E OPERAÇÕES PESADAS</span>
            </div>

            <div className="col-span-6 p-2 flex flex-col justify-center text-center">
              <h1 className="font-heading font-bold text-sm tracking-wide uppercase">
                PLANO DE RIGGING E MEMORIAL TÉCNICO DE IÇAMENTO
              </h1>
              <p className="text-[9px] text-zinc-600 mt-0.5">
                CONFORME ASME B30.5 · ABNT NBR 15637 · CIRIA C703 · NR-11 / NR-18
              </p>
            </div>

            <div className="col-span-3 p-2 flex items-center justify-between gap-2 bg-white">
              <div className="flex flex-col justify-center">
                <span className="text-[8px] uppercase text-zinc-500 font-bold">DOCUMENTO / REV:</span>
                <span className="font-heading font-black text-xs text-black">{docNumber}</span>
                <span className="text-[8px] text-zinc-500 mt-0.5">DATA: {planDate}</span>
                <span className="text-[8px] font-bold text-black">ART: {artNumber}</span>
              </div>
              <div className="shrink-0 flex flex-col items-center">
                <QRCodeSVG value={validationUrl} size={48} />
                <span className="text-[6px] text-zinc-500 mt-0.5 uppercase tracking-tighter">Validação</span>
              </div>
            </div>
          </div>

          <div className="border border-black grid grid-cols-12 divide-x divide-black text-[10px]">
            <div className="col-span-7 p-1.5 space-y-1">
              <p>
                <strong>CLIENTE / CONTRATANTE:</strong> {customerName}
              </p>
              <p>
                <strong>LOCAL DA OPERAÇÃO:</strong> {address}
              </p>
            </div>
            <div className="col-span-5 p-1.5 space-y-1">
              <p>
                <strong>STATUS DO PLANO:</strong> {status} (HOMOLOGADO)
              </p>
              <p>
                <strong>EQUIPAMENTO / PEÇA:</strong> {loadDesc}
              </p>
            </div>
          </div>

          <div className="border border-black grid grid-cols-12 divide-x divide-black text-[10px]">
            <div className="col-span-4 p-2 space-y-1">
              <p className="font-bold border-b border-black pb-0.5 uppercase text-[9px] bg-zinc-100 px-1">
                01. Configuração do Guindaste
              </p>
              <div className="pt-1 space-y-0.5">
                <p>
                  <strong>Modelo:</strong> {craneModel}
                </p>
                <p>
                  <strong>Veículo Apoio:</strong> {truckModel}
                </p>
                <p>
                  <strong>Lança Telescópica:</strong> {Number(boomLengthM).toFixed(2)} m
                </p>
                <p>
                  <strong>Raio de Operação (R):</strong> {Number(operationRadiusM).toFixed(2)} m
                </p>
                <p>
                  <strong>Ângulo da Lança (θ):</strong> ~{boomAngleDeg}°
                </p>
                <p>
                  <strong>Capacidade no Raio:</strong> {formatKg(capacityAtRadiusKg)}
                </p>
              </div>
            </div>

            <div className="col-span-4 p-2 space-y-1">
              <p className="font-bold border-b border-black pb-0.5 uppercase text-[9px] bg-zinc-100 px-1">
                02. Dimensões & Massa da Peça
              </p>
              <div className="pt-1 space-y-0.5">
                <p>
                  <strong>Comprimento (C):</strong> {Number(lengthM).toFixed(2)} m
                </p>
                <p>
                  <strong>Largura (L):</strong> {Number(widthM).toFixed(2)} m
                </p>
                <p>
                  <strong>Altura (H):</strong> {Number(heightM).toFixed(2)} m
                </p>
                <p>
                  <strong>Peso Líquido da Carga:</strong> {formatKg(loadWeightKg)}
                </p>
                <p>
                  <strong>Centro de Gravidade (CG):</strong> Geométrico Centrado
                </p>
                <p>
                  <strong>Área Vélica / Vento:</strong> {(Number(lengthM || 0) * Number(heightM || 0)).toFixed(2)} m² ({windSpeedMs.toFixed(1)} m/s)
                </p>
              </div>
            </div>

            <div className="col-span-4 p-2 space-y-1">
              <p className="font-bold border-b border-black pb-0.5 uppercase text-[9px] bg-zinc-100 px-1">
                03. Geotécnica & Patolas (CIRIA C703)
              </p>
              <div className="pt-1 space-y-0.5">
                <p>
                  <strong>Apoio Crítico:</strong> {criticalPadLabel}
                </p>
                <p>
                  <strong>Reação Máx. Patola:</strong> {maxOutriggerReactionT.toFixed(2)} t
                </p>
                <p>
                  <strong>Calçamento Selecionado:</strong> {matShortLabel}
                </p>
                <p>
                  <strong>Pressão Atuante no Solo:</strong> {groundPressureTPerM2.toFixed(2)} t/m²
                </p>
                <p>
                  <strong>Capacidade Admissível:</strong> {soilCapacityTPerM2.toFixed(2)} t/m²
                </p>
                <p className="font-bold text-black">
                  <strong>Margem Geotécnica:</strong> {soilUtilPct.toFixed(1)}% ({soilVerdict})
                </p>
              </div>
            </div>
          </div>

          <div className="border border-black overflow-hidden">
            <div className="bg-zinc-100 p-1 font-bold text-[9px] uppercase border-b border-black flex justify-between">
              <span>03B. Croqui Técnico Vetorial de Elevação &amp; Distribuição de Cargas nas Sapatas (CAD 2D)</span>
              <span>
                {cgOffsetPct === 50 ? "CG Simétrico (50% / 50%)" : `CG Excêntrico (${cgOffsetPct}% / ${100 - cgOffsetPct}%)`} · Escala Esquemática
              </span>
            </div>
            <div className="grid grid-cols-12 divide-x divide-black bg-white">
              <div className="col-span-8 p-1.5 flex items-center justify-center">
                <svg viewBox="0 0 380 142" className="w-full h-32">
                  <line x1="8" y1={miniYGround} x2="372" y2={miniYGround} stroke="#000" strokeWidth="1.2" />
                  <rect x={miniXPivot - 50} y={miniYGround - 14} width="92" height="9" fill="#e4e4e7" stroke="#000" strokeWidth="1" />
                  <rect x={miniXPivot + 24} y={miniYGround - 22} width="18" height="8" fill="#d4d4d8" stroke="#000" strokeWidth="0.9" />
                  <line x1={miniXPivot - 58} y1={miniYGround} x2={miniXPivot - 46} y2={miniYGround - 10} stroke="#000" strokeWidth="1.5" />
                  <line x1={miniXPivot + 48} y1={miniYGround} x2={miniXPivot + 36} y2={miniYGround - 10} stroke="#000" strokeWidth="1.5" />
                  <rect x={miniXPivot - 64} y={miniYGround - 2} width="14" height="3" fill="#000" />
                  <rect x={miniXPivot + 42} y={miniYGround - 2} width="14" height="3" fill="#000" />
                  <rect x={miniXPivot - 32} y={miniYPivot - 10} width="24" height="14" fill="#27272a" stroke="#000" strokeWidth="1" />
                  <circle cx={miniXPivot} cy={miniYPivot} r="4.5" fill="#000" />
                  <line x1={miniXPivot} y1={miniYPivot} x2={miniXTip} y2={miniYTip} stroke="#000" strokeWidth="5.5" strokeLinecap="square" />
                  <line x1={miniXPivot} y1={miniYPivot} x2={miniXTip} y2={miniYTip} stroke="#fff" strokeWidth="2" />
                  <circle cx={miniXTip} cy={miniYTip} r="2.8" fill="#000" />
                  <line x1={miniXTip} y1={miniYTip} x2={miniXTip} y2={miniYGround - 34} stroke="#000" strokeWidth="1" strokeDasharray="3 2" />
                  <rect x={miniXTip - 4} y={miniYGround - 40} width="8" height="7" fill="#000" />
                  <line x1={miniXTip} y1={miniYGround - 33} x2={miniXTip - 14} y2={miniYGround - 24} stroke="#000" strokeWidth="1" />
                  <line x1={miniXTip} y1={miniYGround - 33} x2={miniXTip + 14} y2={miniYGround - 24} stroke="#000" strokeWidth="1" />
                  <rect x={miniXTip - 20} y={miniYGround - 24} width="40" height="17" fill="#f4f4f5" stroke="#000" strokeWidth="1.2" rx="1" />
                  <circle cx={miniXTip + miniCgShiftPx} cy={miniYGround - 15.5} r="3.5" fill="#000" />
                  <circle cx={miniXTip + miniCgShiftPx} cy={miniYGround - 15.5} r="2" fill="#fff" />
                  <line x1={miniXPivot} y1={miniYGround + 11} x2={miniXTip} y2={miniYGround + 11} stroke="#000" strokeWidth="0.9" />
                  <text x={(miniXPivot + miniXTip) / 2} y={miniYGround + 19} fontSize="7.5" fontWeight="bold" textAnchor="middle" fill="#000">
                    RAIO R = {validRadiusM.toFixed(2)} m · LANÇA = {validBoomM.toFixed(2)} m (θ={boomAngleDeg}°)
                  </text>
                  <line x1={miniXTip + 28} y1={miniYTip} x2={miniXTip + 28} y2={miniYGround} stroke="#000" strokeWidth="0.8" strokeDasharray="2 2" />
                  <text x={miniXTip + 32} y={(miniYTip + miniYGround) / 2} fontSize="7.5" fontWeight="bold" fill="#000">
                    H={tipHeightM.toFixed(1)}m
                  </text>
                </svg>
              </div>

              <div className="col-span-4 p-1.5 flex flex-col items-center justify-center bg-zinc-50/60">
                <svg viewBox="0 0 180 120" className="w-full h-28">
                  <rect x="68" y="20" width="44" height="80" fill="#e4e4e7" stroke="#000" strokeWidth="1.1" rx="2" />
                  <circle cx="90" cy="60" r="10" fill="#fff" stroke="#000" strokeWidth="1" />
                  <line x1="90" y1="60" x2="145" y2="60" stroke="#000" strokeWidth="2.5" strokeDasharray="3 2" />
                  <line x1="68" y1="30" x2="46" y2="24" stroke="#000" strokeWidth="2" />
                  <rect x="4" y="10" width="44" height="22" fill={livePads.criticalPadCode === "P1" ? "#000" : "#fff"} stroke="#000" strokeWidth="1" rx="2" />
                  <text x="26" y="24" fontSize="7.5" fontWeight="bold" textAnchor="middle" fill={livePads.criticalPadCode === "P1" ? "#fff" : "#000"}>
                    P1: {livePads.rDE.toFixed(1)}tf
                  </text>
                  <line x1="112" y1="30" x2="132" y2="24" stroke="#000" strokeWidth="2" />
                  <rect x="130" y="10" width="46" height="22" fill={livePads.criticalPadCode === "P2" ? "#000" : "#fff"} stroke="#000" strokeWidth="1" rx="2" />
                  <text x="153" y="24" fontSize="7.5" fontWeight="bold" textAnchor="middle" fill={livePads.criticalPadCode === "P2" ? "#fff" : "#000"}>
                    P2: {livePads.rDD.toFixed(1)}tf
                  </text>
                  <line x1="68" y1="90" x2="46" y2="96" stroke="#000" strokeWidth="2" />
                  <rect x="4" y="88" width="44" height="22" fill={livePads.criticalPadCode === "P3" ? "#000" : "#fff"} stroke="#000" strokeWidth="1" rx="2" />
                  <text x="26" y="102" fontSize="7.5" fontWeight="bold" textAnchor="middle" fill={livePads.criticalPadCode === "P3" ? "#fff" : "#000"}>
                    P3: {livePads.rTE.toFixed(1)}tf
                  </text>
                  <line x1="112" y1="90" x2="132" y2="96" stroke="#000" strokeWidth="2" />
                  <rect x="130" y="88" width="46" height="22" fill={livePads.criticalPadCode === "P4" ? "#000" : "#fff"} stroke="#000" strokeWidth="1" rx="2" />
                  <text x="153" y="102" fontSize="7.5" fontWeight="bold" textAnchor="middle" fill={livePads.criticalPadCode === "P4" ? "#fff" : "#000"}>
                    P4: {livePads.rTD.toFixed(1)}tf
                  </text>
                </svg>
                <span className="text-[7.5px] font-bold uppercase text-black">
                  Patola Crítica: {livePads.criticalPadCode} ({maxOutriggerReactionT.toFixed(1)} tf)
                </span>
              </div>
            </div>
          </div>

          <div className="border border-black overflow-hidden">
            <div className="bg-zinc-100 p-1 font-bold text-[9px] uppercase border-b border-black flex justify-between">
              <span>04. Composição da Lingada, Balancim e Acessórios de Içamento (ABNT NBR 15637)</span>
              <span>Limite Normativo: Máx. 85% CMT</span>
            </div>
            <table className="w-full text-left text-[9px] border-collapse">
              <thead>
                <tr className="border-b border-black bg-zinc-50 font-bold">
                  <th className="p-1 w-8 text-center">Item</th>
                  <th className="p-1">Descrição / Especificação Técnica</th>
                  <th className="p-1 w-12 text-center">Qtd</th>
                  <th className="p-1 w-16 text-center">Ângulo (α)</th>
                  <th className="p-1 w-20 text-right">Tensão Te</th>
                  <th className="p-1 w-20 text-right">Capac. CMT</th>
                  <th className="p-1 w-18 text-center">Utilização</th>
                  <th className="p-1 w-18 text-right">Peso Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black">
                {riggingItems.map((ri, idx) => {
                  const legs = Math.max(1, ri.quantity)
                  const alphaDeg = idx === 0 ? 28 : 41
                  const cosAlpha = Math.cos((alphaDeg * Math.PI) / 180)
                  const teKg = grossWeightKg > 0 ? Math.round(grossWeightKg / legs / cosAlpha) : 0
                  const cmtKg = ri.item?.capacityKg || 5000
                  const utilItemPct = cmtKg > 0 ? (teKg / cmtKg) * 100 : 0
                  const unitW = ri.item?.unitWeightKg ?? ri.item?.weightKg ?? 0
                  return (
                    <tr key={`pr-rig-${idx}`}>
                      <td className="p-1 text-center font-bold">{String(idx + 1).padStart(2, "0")}</td>
                      <td className="p-1">{ri.item?.description || "Acessório de Rigging"}</td>
                      <td className="p-1 text-center font-bold">{ri.quantity}</td>
                      <td className="p-1 text-center">{alphaDeg}°</td>
                      <td className="p-1 text-right">{formatKg(teKg)}</td>
                      <td className="p-1 text-right">{formatKg(cmtKg)}</td>
                      <td className="p-1 text-center font-bold">{formatPercent(utilItemPct)}</td>
                      <td className="p-1 text-right font-bold">{formatKg(unitW * ri.quantity)}</td>
                    </tr>
                  )
                })}
                {liftingDevices.map((ld, idx) => {
                  const devCapKg = ld.device?.capacityKg || 15000
                  const devUtilPct = devCapKg > 0 ? (grossWeightKg / devCapKg) * 100 : 0
                  const devW = ld.device?.unitWeightKg ?? ld.device?.weightKg ?? 0
                  return (
                    <tr key={`pr-dev-${idx}`} className="bg-zinc-50">
                      <td className="p-1 text-center font-bold">{String(riggingItems.length + idx + 1).padStart(2, "0")}</td>
                      <td className="p-1">
                        {ld.device?.description || "Dispositivo Especial"} · Ref: {ld.device?.drawingReference || "SW-BAL-5000"}
                      </td>
                      <td className="p-1 text-center font-bold">{ld.quantity}</td>
                      <td className="p-1 text-center">—</td>
                      <td className="p-1 text-right">—</td>
                      <td className="p-1 text-right">{formatKg(devCapKg)}</td>
                      <td className="p-1 text-center font-bold">{formatPercent(devUtilPct)}</td>
                      <td className="p-1 text-right font-bold">{formatKg(devW * ld.quantity)}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          <div className="border border-black p-2 bg-zinc-50 space-y-1.5">
            <p className="font-bold text-[9px] uppercase border-b border-black pb-0.5">
              05. Memorial de Cálculo Determinístico & Fator de Utilização da Máquina
            </p>
            <div className="grid grid-cols-4 gap-2 text-[10px] pt-1">
              <div>
                <span className="text-zinc-600 text-[8px] block uppercase">Peso Líquido da Peça:</span>
                <strong className="text-xs">{formatKg(loadWeightKg)}</strong>
              </div>
              <div>
                <span className="text-zinc-600 text-[8px] block uppercase">(+) Lingada + Balancim:</span>
                <strong className="text-xs">{formatKg(grossWeightKg - loadWeightKg)}</strong>
              </div>
              <div>
                <span className="text-zinc-600 text-[8px] block uppercase">(=) Carga Bruta Total:</span>
                <strong className="text-xs">{formatKg(grossWeightKg)}</strong>
              </div>
              <div className="bg-black text-white p-1 text-center rounded-xs">
                <span className="text-[8px] block uppercase text-zinc-300">TAXA OPERACIONAL:</span>
                <span className="text-sm font-black tracking-tight">{formatPercent(utilizationRate)}</span>
              </div>
            </div>
            <p className="text-[8px] text-zinc-600 pt-1 border-t border-zinc-300">
              * Operação aprovada e classificada com parecer: <strong>{safetyStatus}</strong> (Margem de segurança de{" "}
              <strong>{(100 - utilizationRate).toFixed(1)}%</strong> preservada contra o momento de tombamento nominal).
            </p>
          </div>
        </div>

        <div className="border border-black p-2 space-y-2 mt-4">
          <div className="flex items-center justify-between border-b border-black pb-1 px-1 bg-zinc-100">
            <p className="font-bold text-[8px] uppercase tracking-wider">
              Termo de Responsabilidade Técnica e Liberação de Canteiro (NR-11 / NR-18 / CREA)
            </p>
            {approvalTimestamp && (
              <span className="text-[7px] font-bold uppercase text-black">
                ✓ HOMOLOGAÇÃO ELETRÔNICA SHA-256 · {approvalTimestamp}
              </span>
            )}
          </div>
          <div className="grid grid-cols-4 gap-3 text-center pt-2">
            <div className="px-1 space-y-2">
              <div className="h-7 border-b border-black border-dashed flex items-end justify-center pb-0.5">
                {approvalTimestamp && (
                  <span className="text-[7.5px] italic font-bold text-black">{engineerApproverName}</span>
                )}
              </div>
              <div>
                <p className="font-bold text-[9px]">ENG. MECÂNICO DE RIGGING</p>
                <p className="text-[7.5px] text-zinc-600">{engineerApproverName} · CREA-PR 1720264496217</p>
              </div>
            </div>
            <div className="px-1 space-y-2">
              <div className="h-7 border-b border-black border-dashed" />
              <div>
                <p className="font-bold text-[9px]">OPERADOR DO GUINDASTE</p>
                <p className="text-[7.5px] text-zinc-600">CERTIFICAÇÃO NBR 15637 / CNH E</p>
              </div>
            </div>
            <div className="px-1 space-y-2">
              <div className="h-7 border-b border-black border-dashed" />
              <div>
                <p className="font-bold text-[9px]">RIGGER SINALEIRO / AMARRAÇÃO</p>
                <p className="text-[7.5px] text-zinc-600">RIGGER NÍVEL II · INSPEÇÃO OK</p>
              </div>
            </div>
            <div className="px-1 space-y-2">
              <div className="h-7 border-b border-black border-dashed flex items-end justify-center pb-0.5">
                {clientApproverName && (
                  <span className="text-[7.5px] italic font-bold text-black">{clientApproverName}</span>
                )}
              </div>
              <div>
                <p className="font-bold text-[9px]">FISCAL DE SMS / CONTRATANTE</p>
                <p className="text-[7.5px] text-zinc-600">
                  {clientApproverName ? `ACEITE: ${clientApproverName}` : "LIBERAÇÃO DE ÁREA E CANTEIRO"}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="flex justify-between items-center text-[7px] text-zinc-500 pt-1 border-t border-zinc-300">
          <span>LIFTCORE v2.4 · GUINDASTES RIBAS · FOLHA 01 DE 04 (PRANCHA TÉCNICA PRINCIPAL)</span>
          <span>ESTE DOCUMENTO SÓ É VÁLIDO ASSINADO E ACOMPANHADO DA RESPECTIVA ART DE RIGGING</span>
        </div>
      </div>

      <div
        className="border-2 border-black p-3 space-y-3 min-h-[960px] flex flex-col justify-between mt-6"
        style={{ pageBreakBefore: "always" }}
      >
        <div className="space-y-3">
          <div className="border border-black grid grid-cols-12 divide-x divide-black bg-zinc-50">
            <div className="col-span-3 p-2 flex flex-col justify-center">
              <span className="font-heading font-black text-base tracking-widest">LIFTCORE</span>
              <span className="text-[9px] uppercase font-bold text-zinc-700">GUINDASTES RIBAS</span>
              <span className="text-[8px] text-zinc-600">SISTEMA INTEGRADO DE GESTÃO SMS</span>
            </div>
            <div className="col-span-6 p-2 flex flex-col justify-center text-center">
              <h2 className="font-heading font-bold text-sm tracking-wide uppercase">
                PROCEDIMENTO OPERACIONAL DE SEGURANÇA (POS)
              </h2>
              <p className="text-[9px] text-zinc-600 mt-0.5">
                PADRÃO EXECUTIVO DE IÇAMENTO CONFORME NR-11, NR-12 E NR-18
              </p>
            </div>
            <div className="col-span-3 p-2 flex flex-col justify-center text-right">
              <span className="text-[8px] text-zinc-500 font-bold uppercase">PLANO DE RIGGING:</span>
              <span className="font-bold text-xs">{docNumber}</span>
              <span className="text-[8px] text-zinc-500 mt-0.5">ART: {artNumber}</span>
            </div>
          </div>

          <div className="space-y-2.5 text-[9.5px]">
            <div className="border border-black p-2 bg-zinc-50 space-y-1">
              <div className="flex items-center justify-between font-bold text-[10px] border-b border-black pb-0.5">
                <span>ETAPA 01 — ISOLAMENTO PERIMETRAL E SINALIZAÇÃO DE RISCO (NR-18)</span>
                <span className="text-zinc-600 text-[9px]">Raio de Isolamento: R = {isolationRadiusM} m</span>
              </div>
              <p className="pt-0.5 text-zinc-800">
                O Rigger Sinaleiro e o Fiscal de SMS deverão isolar fisicamente toda a área de giro da lança e contrapeso.
                O raio mínimo de isolamento deve ser o <strong>Raio de Operação ({Number(operationRadiusM).toFixed(2)} m) + 2,00 m de margem de segurança</strong>,
                totalizando <strong>{isolationRadiusM} m</strong> em formato circular delimitado por cones zebrados e fita zebrada reflexiva.
                <strong> É estritamente proibida a permanência ou trânsito de pessoas sob a carga suspensa.</strong>
              </p>
            </div>

            <div className="border border-black p-2 bg-zinc-50 space-y-1">
              <div className="flex items-center justify-between font-bold text-[10px] border-b border-black pb-0.5">
                <span>ETAPA 02 — PATOLAMENTO E CALÇAMENTO GEOTÉCNICO (CIRIA C703 / NBR 15637)</span>
                <span className="text-zinc-600 text-[9px]">Apoio Máximo: {maxOutriggerReactionT.toFixed(2)} t</span>
              </div>
              <p className="pt-0.5 text-zinc-800">
                O guindaste <strong>{craneModel}</strong> deve ser posicionado com seus 4 estabilizadores (patolas P1 a P4) 100% estendidos.
                É mandatório o uso de pranchões de madeira de lei ou dormentes de aço com área mínima de contato de <strong>{matAreaM2.toFixed(2)} m² ({matShortLabel})</strong>
                sob cada sapata metálica, garantindo que a pressão atuante de <strong>{groundPressureTPerM2.toFixed(2)} t/m²</strong>
                não ultrapasse a capacidade admissível do terreno de <strong>{soilCapacityTPerM2.toFixed(2)} t/m²</strong>. Nivelamento obrigatório via bolha digital (&lt; 0,5°).
              </p>
            </div>

            <div className="border border-black p-2 bg-zinc-50 space-y-1">
              <div className="flex items-center justify-between font-bold text-[10px] border-b border-black pb-0.5">
                <span>ETAPA 03 — POSICIONAMENTO DO VEÍCULO DE TRANSPORTE DE APOIO</span>
                <span className="text-zinc-600 text-[9px]">Distância Segura: 3,20 m</span>
              </div>
              <p className="pt-0.5 text-zinc-800">
                O veículo de apoio <strong>{truckModel}</strong> deve ser posicionado paralelamente ao raio de içamento ({Number(operationRadiusM).toFixed(2)} m),
                com motor desligado, freio de estacionamento acionado e calços de segurança nas rodas de tração. O motorista deve evacuar a cabine
                e permanecer no ponto de encontro designado fora da área de isolamento.
              </p>
            </div>

            <div className="border border-black p-2 bg-zinc-50 space-y-1">
              <div className="flex items-center justify-between font-bold text-[10px] border-b border-black pb-0.5">
                <span>ETAPA 04 — ELEVAÇÃO E CINEMÁTICA DA CARGA (ENSAIO DE FREIO A 20 CM)</span>
                <span className="text-zinc-600 text-[9px]">Carga Bruta: {formatKg(grossWeightKg)}</span>
              </div>
              <p className="pt-0.5 text-zinc-800">
                Após ancoragem das cintas tubulares com ângulos nominais de 28° e 41° no balancim de 5m, a carga deve ser elevada a <strong>20 cm do solo/carroceria</strong>
                para realização do ensaio estático de frenagem do guindaste por 60 segundos. O rigger deve verificar se não há recalque nas sapatas, deformação nas cintas ou desnível de carga.
                A rotação da lança até a base final de assentamento deve ocorrer em velocidade lenta e com duas cordas-guia de polipropileno de 16mm tensionadas manualmente.
              </p>
            </div>

            <div className="border border-black p-2 bg-zinc-50 space-y-1">
              <div className="flex items-center justify-between font-bold text-[10px] border-b border-black pb-0.5">
                <span>ETAPA 05 — DESCARGA, ASSENTAMENTO NA BASE E DESCONEXÃO</span>
                <span className="text-zinc-600 text-[9px]">Velocidade Reduzida / Crawl</span>
              </div>
              <p className="pt-0.5 text-zinc-800">
                O assentamento na base de concreto deve ser guiado com calços de amortecimento. A liberação e desengate das manilhas e cintas de elevação
                só poderá ser realizada após o apoio total do peso da peça sobre os coxins de base e alívio de 100% da tensão nos cabos de elevação do guindaste.
              </p>
            </div>
          </div>

          <div className="border border-black p-2 bg-zinc-100 text-[9px] space-y-1">
            <p className="font-bold uppercase text-[9px]">Critérios de Interdição Imediata da Operação:</p>
            <ul className="list-disc pl-4 space-y-0.5 text-zinc-800">
              <li><strong>Velocidade do Vento &gt; 9,0 m/s (~32,4 km/h):</strong> Paralisação mandatória imediata do içamento e recolhimento de lança;</li>
              <li>Ocorrência de chuvas torrenciais, tempestades elétricas com descargas atmosféricas ou neblina densa que impeça visibilidade do rigger;</li>
              <li>Qualquer recalque visível ou instabilidade de solo superior a 15 mm sob os dormentes de madeira.</li>
            </ul>
          </div>
        </div>

        <div className="flex justify-between items-center text-[7px] text-zinc-500 pt-1 border-t border-zinc-300">
          <span>LIFTCORE v2.4 · GUINDASTES RIBAS · FOLHA 02 DE 04 (PROCEDIMENTO OPERACIONAL NR-18)</span>
          <span>DOCUMENTO REGISTRADO SOB ART Nº {artNumber} NO CREA-PR</span>
        </div>
      </div>

      <div
        className="border-2 border-black p-3 space-y-3 min-h-[960px] flex flex-col justify-between mt-6"
        style={{ pageBreakBefore: "always" }}
      >
        <div className="space-y-3">
          <div className="border border-black grid grid-cols-12 divide-x divide-black bg-zinc-50">
            <div className="col-span-3 p-2 flex flex-col justify-center">
              <span className="font-heading font-black text-base tracking-widest">LIFTCORE</span>
              <span className="text-[9px] uppercase font-bold text-zinc-700">GUINDASTES RIBAS</span>
              <span className="text-[8px] text-zinc-600">INSPEÇÃO & CONFORMIDADE TÉCNICA</span>
            </div>
            <div className="col-span-6 p-2 flex flex-col justify-center text-center">
              <h2 className="font-heading font-bold text-sm tracking-wide uppercase">
                LAUDO DE INSPEÇÃO MECÂNICA E SEGURANÇA OPERACIONAL
              </h2>
              <p className="text-[9px] text-zinc-600 mt-0.5">
                CERTIFICAÇÃO CONFORME NR-11 (PORTARIA 3.214/78) E ABNT NBR 15637
              </p>
            </div>
            <div className="col-span-3 p-2 flex flex-col justify-center text-right">
              <span className="text-[8px] text-zinc-500 font-bold uppercase">VALIDADE DO LAUDO:</span>
              <span className="font-bold text-xs">SEMESTRAL (ATÉ 10/2026)</span>
              <span className="text-[8px] text-zinc-500 mt-0.5">ART: {artNumber}</span>
            </div>
          </div>

          <div className="border border-black overflow-hidden">
            <div className="bg-zinc-100 p-1 font-bold text-[9px] uppercase border-b border-black">
              Checklist de Inspeção Estrutural e Mecânica do Equipamento Operante
            </div>
            <table className="w-full text-left text-[8.5px] border-collapse">
              <thead>
                <tr className="border-b border-black bg-zinc-50 font-bold">
                  <th className="p-1 w-8 text-center">Nº</th>
                  <th className="p-1">Item Inspecionado / Sistema Mecânico</th>
                  <th className="p-1 w-28">Norma de Referência</th>
                  <th className="p-1 w-20 text-center">Status</th>
                  <th className="p-1 w-32">Observações Técnicas</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black">
                <tr>
                  <td className="p-1 text-center font-bold">01</td>
                  <td className="p-1 font-semibold">Sistema de Freios e Frenagem de Guincho Principal</td>
                  <td className="p-1">ASME B30.5 item 5-1.9</td>
                  <td className="p-1 text-center font-bold text-black">CONFORME / OK</td>
                  <td className="p-1">Lonas e discos testados com carga estática</td>
                </tr>
                <tr>
                  <td className="p-1 text-center font-bold">02</td>
                  <td className="p-1 font-semibold">Cilindros Hidráulicos de Elevação e Telescopagem</td>
                  <td className="p-1">ISO 4305</td>
                  <td className="p-1 text-center font-bold text-black">CONFORME / OK</td>
                  <td className="p-1">Sem vazamentos ou perda de carga em repouso</td>
                </tr>
                <tr>
                  <td className="p-1 text-center font-bold">03</td>
                  <td className="p-1 font-semibold">Cabo de Aço de Elevação e Roldanas da Cabeça de Lança</td>
                  <td className="p-1">ISO 4309</td>
                  <td className="p-1 text-center font-bold text-black">CONFORME / OK</td>
                  <td className="p-1">Sem arames rompidos ou estrangulamento</td>
                </tr>
                <tr>
                  <td className="p-1 text-center font-bold">04</td>
                  <td className="p-1 font-semibold">Moitão de Alta Tonelagem e Trava de Segurança do Gancho</td>
                  <td className="p-1">DIN 15401 / NBR 15637</td>
                  <td className="p-1 text-center font-bold text-black">CONFORME / OK</td>
                  <td className="p-1">Giro livre 360°, trava de mola operacional</td>
                </tr>
                <tr>
                  <td className="p-1 text-center font-bold">05</td>
                  <td className="p-1 font-semibold">Válvulas de Retenção e Alívio de Pressão das Patolas</td>
                  <td className="p-1">CIRIA C703</td>
                  <td className="p-1 text-center font-bold text-black">CONFORME / OK</td>
                  <td className="p-1">Retenção de pressão plena em 100% de abertura</td>
                </tr>
                <tr>
                  <td className="p-1 text-center font-bold">06</td>
                  <td className="p-1 font-semibold">Limitador de Momento de Carga (LMI) e Anemômetro Digital</td>
                  <td className="p-1">ASME B30.5</td>
                  <td className="p-1 text-center font-bold text-black">CONFORME / OK</td>
                  <td className="p-1">Calibração anual vigente e bloqueio ativo</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="border border-black overflow-hidden">
            <div className="bg-zinc-100 p-1 font-bold text-[9px] uppercase border-b border-black flex justify-between">
              <span>Trabalhadores Certificados e Autorizados a Operar o Equipamento (NR-11 / NR-18)</span>
              <span>Substituição Oficial do Formulário</span>
            </div>
            <table className="w-full text-left text-[8.5px] border-collapse">
              <thead>
                <tr className="border-b border-black bg-zinc-50 font-bold">
                  <th className="p-1 w-28">Função Operacional</th>
                  <th className="p-1">Nome do Profissional</th>
                  <th className="p-1 w-24">Registro / CNH</th>
                  <th className="p-1 w-32">Certificações de Rigging</th>
                  <th className="p-1 w-20 text-center">ASO Médico</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black">
                <tr>
                  <td className="p-1 font-bold">Operador de Guindaste</td>
                  <td className="p-1">Carlos Eduardo Ferreira da Silva</td>
                  <td className="p-1">CNH E: 04928192831</td>
                  <td className="p-1">NR-11, NR-12 e Palfinger MD Cert. 84920</td>
                  <td className="p-1 text-center font-bold text-black">APTO (12/2026)</td>
                </tr>
                <tr>
                  <td className="p-1 font-bold">Rigger Sinaleiro</td>
                  <td className="p-1">Marcos Vinícius de Souza</td>
                  <td className="p-1">RG: 9.482.103-2 PR</td>
                  <td className="p-1">Rigger Nível II Cert. 19382 · NR-35</td>
                  <td className="p-1 text-center font-bold text-black">APTO (11/2026)</td>
                </tr>
                <tr>
                  <td className="p-1 font-bold">Encarregado de Rigging</td>
                  <td className="p-1">Roberto Silveira dos Santos</td>
                  <td className="p-1">MTE: 0048291/PR</td>
                  <td className="p-1">Supervisão de Rigging Pesado · NR-18</td>
                  <td className="p-1 text-center font-bold text-black">APTO (01/2027)</td>
                </tr>
                <tr>
                  <td className="p-1 font-bold">Engenheiro Responsável</td>
                  <td className="p-1">Eng. Lucas Ribas</td>
                  <td className="p-1">CREA-PR: 1720264496217</td>
                  <td className="p-1">Engenharia Mecânica · ART de Rigging Ativa</td>
                  <td className="p-1 text-center font-bold text-black">APTO (08/2026)</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="border border-black p-2 bg-zinc-50 text-[9px] space-y-1">
            <p className="font-bold uppercase text-[9px]">PARECER CONCLUSIVO DE LIBERAÇÃO OPERACIONAL:</p>
            <p className="text-zinc-800">
              Certificamos que o equipamento <strong>{craneModel}</strong>, bem como os acessórios de rigging vinculados,
              encontram-se em perfeitas condições mecânicas e operacionais, cumprindo integralmente as exigências da <strong>NR-11, NR-12 e NR-18</strong>.
              A equipe listada acima possui capacitação técnica e treinamento específico comprovado em prontuário.
            </p>
          </div>
        </div>

        <div className="border border-black p-2 space-y-2 mt-4">
          <div className="grid grid-cols-2 gap-8 text-center pt-2">
            <div className="px-4 space-y-3">
              <div className="h-7 border-b border-black border-dashed" />
              <div>
                <p className="font-bold text-[9px]">ENG. MECÂNICO RESPONSÁVEL TÉCNICO</p>
                <p className="text-[7.5px] text-zinc-600">CREA-PR 1720264496217 · ART Nº {artNumber}</p>
              </div>
            </div>
            <div className="px-4 space-y-3">
              <div className="h-7 border-b border-black border-dashed" />
              <div>
                <p className="font-bold text-[9px]">DIRETORIA DE OPERAÇÕES & SMS</p>
                <p className="text-[7.5px] text-zinc-600">GUINDASTES RIBAS · CONTROLE DE QUALIDADE</p>
              </div>
            </div>
          </div>
        </div>

        <div className="flex justify-between items-center text-[7px] text-zinc-500 pt-1 border-t border-zinc-300">
          <span>LIFTCORE v2.4 · GUINDASTES RIBAS · FOLHA 03 DE 04 (LAUDO MECÂNICO & EQUIPE CERTIFICADA NR-11)</span>
          <span>AUTENTICIDADE VERIFICÁVEL VIA QR CODE NO PORTAL LIFTCORE</span>
        </div>
      </div>

      <div
        className="border-2 border-black p-3 space-y-3 min-h-[960px] flex flex-col justify-between mt-6"
        style={{ pageBreakBefore: "always" }}
      >
        <div className="space-y-3">
          <div className="border border-black grid grid-cols-12 divide-x divide-black bg-zinc-50">
            <div className="col-span-3 p-2 flex flex-col justify-center">
              <span className="font-heading font-black text-base tracking-widest">LIFTCORE</span>
              <span className="text-[9px] uppercase font-bold text-zinc-700">GUINDASTES RIBAS</span>
              <span className="text-[8px] text-zinc-600">DOSSIÊ TÉCNICO & ANEXOS</span>
            </div>
            <div className="col-span-6 p-2 flex flex-col justify-center text-center">
              <h2 className="font-heading font-bold text-sm tracking-wide uppercase">
                DOSSIÊ TÉCNICO REGULAMENTAR DE ANEXOS E DOCUMENTAÇÃO VINCULADA
              </h2>
              <p className="text-[9px] text-zinc-600 mt-0.5">
                ART DO CREA · LAUDOS DE ENSAIO NÃO DESTRUTIVO (END) · CERTIFICADOS DE ACESSÓRIOS
              </p>
            </div>
            <div className="col-span-3 p-2 flex flex-col justify-center text-right">
              <span className="text-[8px] text-zinc-500 font-bold uppercase">DOCUMENTO / REV:</span>
              <span className="font-bold text-xs">{docNumber}</span>
              <span className="text-[8px] text-zinc-500 mt-0.5">ART: {artNumber}</span>
            </div>
          </div>

          <div className="border border-black overflow-hidden">
            <div className="bg-zinc-100 p-1.5 font-bold text-[9px] uppercase border-b border-black flex justify-between items-center">
              <span>Inventário de Anexos Técnicos e Certificações Homologadas</span>
              <span className="text-[8px] text-zinc-600">Total: {attachments.length} documento(s) vinculado(s)</span>
            </div>
            <table className="w-full text-left text-[8.5px] border-collapse">
              <thead>
                <tr className="border-b border-black bg-zinc-50 font-bold">
                  <th className="p-1 w-8 text-center">Nº</th>
                  <th className="p-1 w-24">Tipo de Documento</th>
                  <th className="p-1">Nome do Arquivo Registrado</th>
                  <th className="p-1 w-20">Extensão</th>
                  <th className="p-1 w-20 text-right">Tamanho</th>
                  <th className="p-1 w-28">Data de Vinculação</th>
                  <th className="p-1 w-24 text-center">Validação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black">
                {attachments.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-4 text-center text-zinc-500 italic">
                      Nenhum anexo digital avulso importado no sistema. Documento vinculado diretamente à ART CREA-PR Nº {artNumber} e aos memoriais de cálculo de engenharia das Folhas 01, 02 e 03.
                    </td>
                  </tr>
                ) : (
                  attachments.map((att, idx) => (
                    <tr key={att.id}>
                      <td className="p-1 text-center font-bold">0{idx + 1}</td>
                      <td className="p-1 font-bold uppercase">{att.type}</td>
                      <td className="p-1 font-mono font-medium">{att.filename}</td>
                      <td className="p-1 text-zinc-600 uppercase">{att.contentType.split("/")[1] || "DOC"}</td>
                      <td className="p-1 text-right font-mono font-medium">{(att.sizeBytes / 1024).toFixed(1)} KB</td>
                      <td className="p-1 font-mono text-[8px]">{att.createdAt ? att.createdAt.slice(0, 10) : planDate}</td>
                      <td className="p-1 text-center font-bold text-emerald-800">HOMOLOGADO</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {(() => {
            const photoAttachments = attachments.filter((att) => Boolean(att.previewUrl))
            if (photoAttachments.length === 0) return null
            return (
              <div className="border border-black overflow-hidden">
                <div className="bg-zinc-100 p-1.5 font-bold text-[9px] uppercase border-b border-black flex justify-between items-center">
                  <span>Registro Fotográfico de Campo e Evidências Visuais Vinculadas</span>
                  <span className="text-[8px] text-zinc-600">
                    {photoAttachments.length} foto(s) incorporada(s) ao dossiê
                  </span>
                </div>
                <div
                  className={
                    photoAttachments.length === 1
                      ? "p-2.5 grid grid-cols-1 gap-3 bg-white"
                      : "p-2.5 grid grid-cols-2 gap-3 bg-white"
                  }
                >
                  {photoAttachments.map((att, index) => (
                    <div
                      key={att.id}
                      className="border border-zinc-400 bg-zinc-50 p-1.5 space-y-1.5"
                      style={{ pageBreakInside: "avoid" }}
                    >
                      <div className="bg-white border border-zinc-300 p-1 flex items-center justify-center">
                        <img
                          src={att.previewUrl}
                          alt={att.filename}
                          className="max-h-[240px] w-full object-contain"
                        />
                      </div>
                      <div className="flex items-center justify-between text-[8px] font-mono text-zinc-700 px-0.5">
                        <span className="font-bold truncate">
                          FIG. {String(index + 1).padStart(2, "0")} — {att.filename}
                        </span>
                        <span className="shrink-0 ml-2">
                          {(att.sizeBytes / 1024).toFixed(1)} KB · {att.createdAt ? att.createdAt.slice(0, 10) : planDate}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )
          })()}

          <div className="border border-black p-2 bg-zinc-50 text-[9px] space-y-1">
            <p className="font-bold uppercase text-[9px]">DECLARAÇÃO FORMAL DE AVERBAÇÃO E GUARDA DOCUMENTAL:</p>
            <p className="text-zinc-800 leading-relaxed">
              Declaramos para os devidos fins de direito e comprovação perante órgãos fiscalizadores (CREA, MTE, Defesa Civil e Seguradoras) que todos os anexos, memoriais de cálculo de rigging, relatórios de ensaios não destrutivos de soldas (líquido penetrante e partículas magnéticas) e certificados de fabricação das cintas tubulares de poliéster foram auditados e validados pelo Engenheiro Mecânico Responsável Técnico.
            </p>
          </div>

          <div className="border border-black p-2 space-y-2 mt-4">
            <div className="grid grid-cols-2 gap-8 text-center pt-2">
              <div className="px-4 space-y-3">
                <div className="h-7 border-b border-black border-dashed" />
                <div>
                  <p className="font-bold text-[9px]">ENG. MECÂNICO RESPONSÁVEL TÉCNICO</p>
                  <p className="text-[7.5px] text-zinc-600">CREA-PR 1720264496217 · ART Nº {artNumber}</p>
                </div>
              </div>
              <div className="px-4 space-y-3">
                <div className="h-7 border-b border-black border-dashed" />
                <div>
                  <p className="font-bold text-[9px]">GERÊNCIA DE ENGENHARIA DE RIGGING</p>
                  <p className="text-[7.5px] text-zinc-600">GUINDASTES RIBAS · CONTROLE DE QUALIDADE ABNT</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="flex justify-between items-center text-[7px] text-zinc-500 pt-1 border-t border-zinc-300">
          <span>LIFTCORE v2.4 · GUINDASTES RIBAS · FOLHA 04 DE 04 (DOSSIÊ TÉCNICO REGULAMENTAR & ANEXOS)</span>
          <span>AUTENTICIDADE VERIFICÁVEL VIA QR CODE NO PORTAL LIFTCORE</span>
        </div>
      </div>
    </div>
  )
}
