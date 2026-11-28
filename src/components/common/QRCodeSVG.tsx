export interface QRCodeSVGProps {
  value: string
  size?: number
  className?: string
}

export function QRCodeSVG({ value, size = 80, className }: QRCodeSVGProps) {
  const hash = Array.from(value).reduce((acc, char, i) => acc + char.charCodeAt(0) * (i + 1), 0)

  const MATRIX_SIZE = 25
  const matrix: boolean[][] = Array.from({ length: MATRIX_SIZE }, () =>
    Array(MATRIX_SIZE).fill(false)
  )

  const drawFinder = (startX: number, startY: number) => {
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 7; c++) {
        const isBorder = r === 0 || r === 6 || c === 0 || c === 6
        const isCenter = r >= 2 && r <= 4 && c >= 2 && c <= 4
        matrix[startY + r][startX + c] = isBorder || isCenter
      }
    }
  }

  drawFinder(0, 0)
  drawFinder(MATRIX_SIZE - 7, 0)
  drawFinder(0, MATRIX_SIZE - 7)

  for (let i = 0; i < 8; i++) {
    if (i < MATRIX_SIZE) {
      matrix[7][i] = false
      matrix[i][7] = false
      matrix[7][MATRIX_SIZE - 1 - i] = false
      matrix[i][MATRIX_SIZE - 8] = false
      matrix[MATRIX_SIZE - 8][i] = false
      matrix[MATRIX_SIZE - 1 - i][7] = false
    }
  }

  for (let i = 8; i < MATRIX_SIZE - 8; i++) {
    matrix[6][i] = i % 2 === 0
    matrix[i][6] = i % 2 === 0
  }

  const alignX = MATRIX_SIZE - 9
  const alignY = MATRIX_SIZE - 9
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 5; c++) {
      const isBorder = r === 0 || r === 4 || c === 0 || c === 4
      const isCenter = r === 2 && c === 2
      matrix[alignY + r][alignX + c] = isBorder || isCenter
    }
  }

  let seed = hash
  for (let r = 0; r < MATRIX_SIZE; r++) {
    for (let c = 0; c < MATRIX_SIZE; c++) {
      if (
        (r < 8 && c < 8) ||
        (r < 8 && c >= MATRIX_SIZE - 8) ||
        (r >= MATRIX_SIZE - 8 && c < 8) ||
        (r >= alignY && r < alignY + 5 && c >= alignX && c < alignX + 5) ||
        r === 6 ||
        c === 6
      ) {
        continue
      }
      seed = (seed * 9301 + 49297) % 233280
      matrix[r][c] = seed % 2 === 0
    }
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${MATRIX_SIZE} ${MATRIX_SIZE}`}
      className={className}
      shapeRendering="crispEdges"
      role="img"
      aria-label={`QR Code para ${value}`}
    >
      <rect width={MATRIX_SIZE} height={MATRIX_SIZE} fill="#ffffff" />
      {matrix.map((row, r) =>
        row.map((filled, c) =>
          filled ? <rect key={`${r}-${c}`} x={c} y={r} width="1" height="1" fill="#000000" /> : null
        )
      )}
    </svg>
  )
}
