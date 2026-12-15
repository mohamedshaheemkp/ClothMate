import { Component, computed, input } from '@angular/core';

interface LandmarkPoint {
  key: string;
  name: string;
  x: number;
  y: number;
  instruction: string;
}

@Component({
  selector: 'app-garment-guide',
  template: `
    <div class="guide-container">
      <div class="guide-header">
        <span class="guide-badge">📐 Visual Landmark Blueprint</span>
        <span class="garment-name">{{ garmentDisplayName() || 'Garment Guide' }}</span>
      </div>

      <!-- Reference Card Guide (Active during the 4 card steps) -->
      @if (isCardStep()) {
        <div class="blueprint-card">
          <div class="card-instruction">
            <span class="badge-step">CALIBRATION TARGET</span>
            <h4>ISO Bank Card (8.56 cm × 5.40 cm)</h4>
            <p class="highlight-note">⚠️ <b>Important:</b> Place the card flat. The <b>long edge (8.56 cm)</b> must be horizontal (top edge).</p>
          </div>

          <svg viewBox="0 0 320 210" class="guide-svg">
            <!-- Card Body -->
            <rect x="30" y="35" width="260" height="150" rx="10" class="card-rect" />
            <rect x="50" y="65" width="45" height="35" rx="4" class="card-chip" />
            
            <!-- Dimension indicators -->
            <line x1="30" y1="20" x2="290" y2="20" class="dimension-line" />
            <text x="160" y="16" text-anchor="middle" class="dimension-text">8.56 cm (LONG EDGE = TOP)</text>
            
            <line x1="305" y1="35" x2="305" y2="185" class="dimension-line" />
            <text x="312" y="115" text-anchor="start" class="dimension-text">5.4 cm</text>

            <!-- Card Corners -->
            <!-- 1. Top Left -->
            <g [class.active-target]="activeKey() === 'card:top_left'">
              <circle cx="30" cy="35" r="9" class="corner-dot" />
              <text x="30" y="39" class="corner-num">1</text>
              <text x="35" y="55" class="corner-label">Top-Left</text>
            </g>

            <!-- 2. Top Right -->
            <g [class.active-target]="activeKey() === 'card:top_right'">
              <circle cx="290" cy="35" r="9" class="corner-dot" />
              <text x="290" y="39" class="corner-num">2</text>
              <text x="250" y="55" class="corner-label">Top-Right</text>
            </g>

            <!-- 3. Bottom Right -->
            <g [class.active-target]="activeKey() === 'card:bottom_right'">
              <circle cx="290" cy="185" r="9" class="corner-dot" />
              <text x="290" y="189" class="corner-num">3</text>
              <text x="235" y="178" class="corner-label">Bottom-Right</text>
            </g>

            <!-- 4. Bottom Left -->
            <g [class.active-target]="activeKey() === 'card:bottom_left'">
              <circle cx="30" cy="185" r="9" class="corner-dot" />
              <text x="30" y="189" class="corner-num">4</text>
              <text x="40" y="178" class="corner-label">Bottom-Left</text>
            </g>
          </svg>
        </div>
      } @else {
        <!-- Garment Landmark Guide -->
        <div class="blueprint-card">
          <div class="current-callout">
            <span class="active-badge">CURRENT POINT</span>
            <h4>{{ currentPointInfo()?.name || activeKey() }}</h4>
            <p>{{ currentPointInfo()?.instruction || stepLabel() }}</p>
          </div>

          <svg viewBox="-60 0 440 360" class="guide-svg">
            @if (isBottomCategory()) {
              <!-- Trousers / Pants / Shorts Schematic Outline -->
              <path
                d="M 90 40 L 230 40 L 245 130 L 225 320 L 175 320 L 160 160 L 145 320 L 95 320 L 75 130 Z"
                class="garment-silhouette"
              />
              <line x1="90" y1="52" x2="230" y2="52" class="seam-line" /> <!-- Waistband seam -->
              <line x1="75" y1="130" x2="245" y2="130" class="guide-dashed" /> <!-- Hip / Seat line -->
              <line x1="88" y1="235" x2="152" y2="235" class="guide-dashed" /> <!-- Knee line -->
            } @else if (isDressCategory()) {
              <!-- Dress Schematic Outline -->
              <path
                d="M 120 40 C 135 60 185 60 200 40 L 245 75 L 215 130 L 205 180 L 270 330 L 50 330 L 115 180 L 105 130 L 75 75 Z"
                class="garment-silhouette"
              />
              <path d="M 120 40 C 140 65 180 65 200 40" class="seam-line" />
              <line x1="105" y1="130" x2="215" y2="130" class="guide-dashed" /> <!-- Bust line -->
              <line x1="115" y1="180" x2="205" y2="180" class="guide-dashed" /> <!-- Waist line -->
            } @else {
              <!-- Tops: shirt with short sleeves -->
              <path
                d="M 125 45 C 140 62 180 62 195 45 L 240 70 L 285 150 L 245 165
                   L 215 125 L 212 320 L 108 320 L 105 125 L 75 165 L 35 150 L 80 70 Z"
                class="garment-silhouette"
              />
              <path d="M 125 45 C 140 65 180 65 195 45" class="seam-line" /> <!-- Collar -->
              <line x1="125" y1="45" x2="80" y2="70" class="seam-line" /> <!-- Left Shoulder Seam -->
              <line x1="195" y1="45" x2="240" y2="70" class="seam-line" /> <!-- Right Shoulder Seam -->
              <line x1="105" y1="125" x2="215" y2="125" class="guide-dashed" /> <!-- Chest line -->
              <line x1="107" y1="225" x2="213" y2="225" class="guide-dashed" /> <!-- Waist line -->
            }

            <!-- Render All Landmark Pins for this garment -->
            @for (pt of currentLandmarks(); track pt.key) {
              <g
                class="landmark-pin"
                [class.active-target]="activeKey() === pt.key"
                [attr.transform]="'translate(' + pt.x + ',' + pt.y + ')'"
              >
                <!-- Pulse circle only on active -->
                @if (activeKey() === pt.key) {
                  <circle cx="0" cy="0" r="16" class="pulse-ring" />
                  <circle cx="0" cy="0" r="24" class="pulse-ring outer" />
                }
                <circle cx="0" cy="0" r="7" class="pin-dot" />
                <circle cx="0" cy="0" r="3" class="pin-inner" />
                
                <!-- Label for landmark -->
                @if (pt.key === 'hem_center') {
                  <text
                    x="0"
                    y="18"
                    text-anchor="middle"
                    class="pin-text"
                    [class.text-active]="activeKey() === pt.key"
                  >
                    {{ pt.name }}
                  </text>
                } @else {
                  <text
                    [attr.x]="pt.x < 160 ? -11 : 11"
                    y="4"
                    [attr.text-anchor]="pt.x < 160 ? 'end' : 'start'"
                    class="pin-text"
                    [class.text-active]="activeKey() === pt.key"
                  >
                    {{ pt.name }}
                  </text>
                }
              </g>
            }
          </svg>
        </div>
      }
    </div>
  `,
  styles: [`
    :host {
      display: block;
    }
    .guide-container {
      background: #ffffff;
      border: 1px solid #e0e0e0;
      border-radius: 8px;
      overflow: hidden;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
    }
    .guide-header {
      background: #f8f9fa;
      padding: 10px 14px;
      border-bottom: 1px solid #e9ecef;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .guide-badge {
      font-size: 12px;
      font-weight: 700;
      text-transform: uppercase;
      color: #1976d2;
      letter-spacing: 0.5px;
    }
    .garment-name {
      font-size: 13px;
      color: #495057;
      font-weight: 600;
    }
    .blueprint-card {
      padding: 14px;
    }
    .card-instruction, .current-callout {
      background: #f0f7ff;
      border-left: 4px solid #0066cc;
      padding: 10px 12px;
      border-radius: 4px;
      margin-bottom: 12px;
    }
    .badge-step, .active-badge {
      font-size: 11px;
      font-weight: 700;
      color: #0066cc;
      text-transform: uppercase;
    }
    h4 {
      margin: 4px 0 6px 0;
      font-size: 15px;
      color: #1a1a1a;
    }
    p {
      margin: 0;
      font-size: 13px;
      color: #444;
      line-height: 1.4;
    }
    .highlight-note {
      color: #c0392b;
      margin-top: 6px;
    }
    .guide-svg {
      width: 100%;
      max-height: 380px;
      display: block;
      margin: 0 auto;
      background: #fdfdfd;
      border-radius: 6px;
      border: 1px solid #f1f3f5;
    }

    /* Card SVG Styles */
    .card-rect {
      fill: #1e3a8a;
      stroke: #0f172a;
      stroke-width: 2;
    }
    .card-chip {
      fill: #fbbf24;
      stroke: #d97706;
      stroke-width: 1.5;
    }
    .dimension-line {
      stroke: #ef4444;
      stroke-width: 1.5;
      stroke-dasharray: 4 2;
    }
    .dimension-text {
      fill: #dc2626;
      font-size: 11px;
      font-weight: bold;
    }
    .corner-dot {
      fill: #ffffff;
      stroke: #ef4444;
      stroke-width: 3;
    }
    .corner-num {
      fill: #ef4444;
      font-size: 10px;
      font-weight: 900;
      text-anchor: middle;
      dominant-baseline: central;
    }
    .corner-label {
      fill: #1e293b;
      font-size: 11px;
      font-weight: 700;
    }

    /* Garment Silhouette */
    .garment-silhouette {
      fill: #e0f2fe;
      stroke: #0284c7;
      stroke-width: 2.5;
      stroke-linejoin: round;
    }
    .seam-line {
      stroke: #0369a1;
      stroke-width: 1.8;
      stroke-dasharray: 3 2;
    }
    .guide-dashed {
      stroke: #94a3b8;
      stroke-width: 1.2;
      stroke-dasharray: 4 4;
    }

    /* Landmark Pins */
    .pin-dot {
      fill: #0284c7;
      stroke: #ffffff;
      stroke-width: 2;
    }
    .pin-inner {
      fill: #ffffff;
    }
    .pin-text {
      font-size: 11px;
      font-weight: 600;
      fill: #334155;
    }
    .text-active {
      font-weight: 800;
      fill: #15803d;
      font-size: 12px;
    }

    /* Active Target Animation */
    .active-target .pin-dot {
      fill: #16a34a;
      stroke: #ffffff;
      stroke-width: 2.5;
    }
    .active-target .corner-dot {
      fill: #22c55e;
      stroke: #15803d;
      stroke-width: 3;
    }
    .active-target .corner-num {
      fill: #ffffff;
    }
    .pulse-ring {
      fill: none;
      stroke: #22c55e;
      stroke-width: 2;
      animation: pulse 1.5s infinite ease-out;
    }
    .pulse-ring.outer {
      animation: pulse 1.5s infinite ease-out 0.4s;
    }
    @keyframes pulse {
      0% {
        r: 8px;
        opacity: 0.9;
      }
      100% {
        r: 26px;
        opacity: 0;
      }
    }
  `]
})
export class GarmentGuideComponent {
  stepKey = input<string | null>(null);
  stepLabel = input<string | null>(null);
  category = input<string | null>('top');
  garmentDisplayName = input<string | null>(null);

  isCardStep = computed(() => {
    const k = this.stepKey();
    return !!k && k.startsWith('card:');
  });

  activeKey = computed(() => this.stepKey() || '');

  isBottomCategory = computed(() => {
    const cat = (this.category() || '').toLowerCase();
    return cat === 'bottom' || cat.includes('trouser') || cat.includes('pant') || cat.includes('skirt') || cat.includes('shorts') || cat.includes('legging');
  });

  isDressCategory = computed(() => {
    const cat = (this.category() || '').toLowerCase();
    return cat.includes('dress');
  });

  // Anatomical landmark coordinates for TOPS
  private topLandmarks: LandmarkPoint[] = [
    { key: 'neck_shoulder', name: 'Collar / shoulder', x: 125, y: 45, instruction: 'Highest point of shoulder next to collar (starting point for length)' },
    { key: 'shoulder_left', name: 'Left Shoulder', x: 80, y: 70, instruction: 'Where outer shoulder seam meets the left sleeve' },
    { key: 'shoulder_right', name: 'Right Shoulder', x: 240, y: 70, instruction: 'Where outer shoulder seam meets the right sleeve' },
    { key: 'chest_left', name: 'Left Armpit', x: 105, y: 125, instruction: 'Left armpit: where sleeve meets side seam (armpit to armpit chest)' },
    { key: 'chest_right', name: 'Right Armpit', x: 215, y: 125, instruction: 'Right armpit: where sleeve meets side seam (armpit to armpit chest)' },
    { key: 'waist_left', name: 'Left Waist', x: 107, y: 225, instruction: 'Left side seam at waist level (halfway to hem)' },
    { key: 'waist_right', name: 'Right Waist', x: 213, y: 225, instruction: 'Right side seam at waist level (halfway to hem)' },
    { key: 'hem_left', name: 'Left Hem', x: 108, y: 320, instruction: 'Bottom left corner of the hem' },
    { key: 'hem_center', name: 'Hem Center', x: 160, y: 320, instruction: 'Bottom hem straight down from collar' },
    { key: 'hem_right', name: 'Right Hem', x: 212, y: 320, instruction: 'Bottom right corner of the hem' },
    { key: 'sleeve_end', name: 'Sleeve Cuff (left)', x: 35, y: 150, instruction: 'Outer end of the left sleeve cuff' },
  ];

  // Anatomical landmark coordinates for BOTTOMS
  private bottomLandmarks: LandmarkPoint[] = [
    { key: 'waist_left', name: 'Upper Waist Left', x: 90, y: 40, instruction: 'Left end of waistband top edge' },
    { key: 'waistband_center', name: 'Waist Center', x: 160, y: 40, instruction: 'Center of top waistband directly above front zipper' },
    { key: 'waist_right', name: 'Upper Waist Right', x: 230, y: 40, instruction: 'Right end of waistband top edge' },
    { key: 'crotch', name: 'Crotch (Legs Joint)', x: 160, y: 160, instruction: 'Crotch point: where inner leg seams join together' },
    { key: 'hip_left', name: 'Hip Left (Zipper End)', x: 75, y: 130, instruction: 'Left outer seam at the level of zipper bottom / crotch' },
    { key: 'hip_right', name: 'Hip Right (Zipper End)', x: 245, y: 130, instruction: 'Right outer seam at the level of zipper bottom / crotch' },
    { key: 'thigh_outer', name: 'Thigh Outer', x: 80, y: 180, instruction: 'Outer thigh ~2.5 cm below crotch' },
    { key: 'thigh_inner', name: 'Thigh Inner', x: 155, y: 180, instruction: 'Inner thigh at same height as outer thigh' },
    { key: 'knee_outer', name: 'Knee Outer', x: 88, y: 235, instruction: 'Outer seam at knee level' },
    { key: 'knee_inner', name: 'Knee Inner', x: 152, y: 235, instruction: 'Inner seam at knee level' },
    { key: 'hem_outer', name: 'Leg Bottom Outer', x: 95, y: 320, instruction: 'Bottom of leg: outer corner' },
    { key: 'hem_inner', name: 'Leg Bottom Inner', x: 145, y: 320, instruction: 'Bottom of leg: inner corner (for length from crotch)' },
  ];

  // Landmarks for DRESSES
  private dressLandmarks: LandmarkPoint[] = [
    { key: 'neck_shoulder', name: 'Neck / Shoulder', x: 120, y: 40, instruction: 'Highest point of shoulder seam next to neckline' },
    { key: 'shoulder_left', name: 'Left Shoulder', x: 75, y: 75, instruction: 'Left outer shoulder seam' },
    { key: 'shoulder_right', name: 'Right Shoulder', x: 245, y: 75, instruction: 'Right outer shoulder seam' },
    { key: 'bust_left', name: 'Left Bust / Armpit', x: 105, y: 130, instruction: 'Side seam at bust line' },
    { key: 'bust_right', name: 'Right Bust / Armpit', x: 215, y: 130, instruction: 'Right side seam at bust line' },
    { key: 'waist_left', name: 'Left Waist', x: 115, y: 180, instruction: 'Narrowest waist point' },
    { key: 'waist_right', name: 'Right Waist', x: 205, y: 180, instruction: 'Right side seam at waist' },
    { key: 'hem_left', name: 'Left Hem Corner', x: 50, y: 330, instruction: 'Bottom left flare corner' },
    { key: 'hem_center', name: 'Center Hem', x: 160, y: 330, instruction: 'Bottom center hem' },
    { key: 'hem_right', name: 'Right Hem Corner', x: 270, y: 330, instruction: 'Bottom right flare corner' },
  ];

  currentLandmarks = computed(() => {
    if (this.isBottomCategory()) return this.bottomLandmarks;
    if (this.isDressCategory()) return this.dressLandmarks;
    return this.topLandmarks;
  });

  currentPointInfo = computed(() => {
    const k = this.activeKey();
    return this.currentLandmarks().find(p => p.key === k) || null;
  });
}
