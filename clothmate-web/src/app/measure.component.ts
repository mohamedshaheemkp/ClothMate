import { Component, ElementRef, ViewChild, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { GarmentGuideComponent } from './garment-guide.component';
import { CardDetectorService } from './card-detector.service';

interface GarmentInfo {
  id: string;
  gender?: string | null;
  category?: string | null;
  display_name?: string;
}

interface PointSpec {
  name: string;
  instruction: string;
  required?: boolean;
}

interface Step {
  key: string;
  label: string;
  required: boolean;
}

interface XY {
  x: number;
  y: number;
}

interface MeasurementRow {
  name: string;
  tailor_measure?: string;
  flat_cm: number;
  garment_circumference_cm?: number | null;
  ease_cm?: number | null;
  estimated_body_cm?: number | null;
}

interface SizeInfo {
  basis: string;
  basis_body_cm: number;
  basis_inches: number;
  letter: string;
  number: string;
  status: 'ok' | 'between' | 'out_of_range';
  alt_letter?: string | null;
  alt_number?: string | null;
  chart_status?: string;
}

interface MeasureResult {
  garment_id: string;
  fit: string;
  method?: string;
  unit?: string;
  capture_method?: string;
  points_source?: 'user_confirmed' | 'suggested';
  model_version?: string;
  confidence?: number;
  fallback_to_manual?: boolean;
  session_id: string;
  measurements: MeasurementRow[];
  size?: SizeInfo | null;
  warnings?: string[];
  ease_status?: string;
}

interface SessionHistoryItem {
  id: string;
  created_at: string;
  garment_id: string;
  fit: string;
  method: string;
  size_letter?: string | null;
  size_number?: string | null;
}

const CARD_STEPS: Step[] = [
  { key: 'card:top_left', label: 'Reference corner 1 of 4: TOP-LEFT (card long edge is "top")', required: true },
  { key: 'card:top_right', label: 'Reference corner 2 of 4: TOP-RIGHT', required: true },
  { key: 'card:bottom_right', label: 'Reference corner 3 of 4: BOTTOM-RIGHT', required: true },
  { key: 'card:bottom_left', label: 'Reference corner 4 of 4: BOTTOM-LEFT', required: true },
];

@Component({
  selector: 'app-measure',
  standalone: true,
  imports: [FormsModule, GarmentGuideComponent],
  template: `
    <div class="measure-container">
      <div class="header-row">
        <div>
          <h2>ClothMate — Garment Measurement</h2>
          <p class="subtitle">Semi-automatic tailoring measurements from overhead photos</p>
        </div>
        <div class="nav-tabs">
          <button
            type="button"
            class="tab-btn"
            [class.active]="activeTab() === 'measure'"
            (click)="switchTab('measure')"
          >
            📏 Live Measurement
          </button>
          <button
            type="button"
            class="tab-btn"
            [class.active]="activeTab() === 'history'"
            (click)="switchTab('history')"
          >
            📋 Session History
          </button>
        </div>
      </div>

      @if (activeTab() === 'measure') {
        <div class="control-panel">
          <label>
            <b>Garment:</b>
            <select [ngModel]="garmentId()" (ngModelChange)="selectGarment($event)">
              <option value="">-- Choose a Garment --</option>
              @for (g of garments(); track g.id) {
                <option [value]="g.id">{{ g.display_name ?? g.id }} ({{ g.gender }}, {{ g.category }})</option>
              }
            </select>
          </label>

          <label>
            <b>Fit Preference:</b>
            <select [(ngModel)]="fit">
              <option value="slim">Slim</option>
              <option value="regular">Regular</option>
              <option value="loose">Loose</option>
            </select>
          </label>

          <label>
            <b>Unit:</b>
            <select [ngModel]="displayUnit()" (ngModelChange)="displayUnit.set($event)">
              <option value="cm">Centimetres (cm)</option>
              <option value="inch">Inches (in)</option>
            </select>
          </label>

          <label>
            <b>Photo (Kept 100% in your browser):</b>
            <input type="file" accept="image/jpeg,image/png,image/webp" (change)="onFile($event)" />
          </label>
        </div>

        @if (error()) {
          <p class="error-box">{{ error() }}</p>
        }
        @if (hint()) {
          <p class="hint-box">{{ hint() }}</p>
        }

        @if (steps().length && hasImage()) {
          <div class="instruction-box">
            @if (currentStep(); as s) {
              <span class="step-indicator">Step {{ stepIndex() + 1 }} of {{ steps().length }}:</span>
              <span class="step-label">{{ s.label }}</span>
              @if (isCardStep()) {
                <button
                  type="button"
                  class="btn-snap"
                  [class.active]="cardSnapMode()"
                  (click)="toggleCardSnap()"
                  title="Click anywhere on the card to auto-snap all 4 corners"
                >
                  {{ cardSnapMode() ? '🎯 1-Click Card Snap: ON' : '🎯 1-Click Card Snap: OFF' }}
                </button>
              }
              @if (!isCardStep() && garmentId()) {
                <button
                  type="button"
                  class="btn-ai"
                  (click)="suggestPoints()"
                  [disabled]="busy() || predictingLandmarks()"
                  title="Suggest starting landmark pins (drag pins to adjust)"
                >
                  {{ predictingLandmarks() ? 'Suggesting Points...' : 'Suggest Points' }}
                </button>
                <span class="drag-hint">Drag pins to adjust</span>
              }
              @if (!s.required) {
                <button class="btn-skip" (click)="skip()">Skip</button>
              }
            } @else {
              <span class="step-indicator">All points placed!</span>
              <span class="drag-hint">Drag pins to adjust</span>
              @if (pointsSource() === 'suggested') {
                <button type="button" class="btn-confirm" (click)="confirmPoints()">
                  Confirm points
                </button>
              }
              <button class="btn-calculate" (click)="submit()" [disabled]="busy()">
                {{ busy() ? 'Calculating...' : 'Calculate Measurements' }}
              </button>
            }
            <button class="btn-undo" (click)="undo()" [disabled]="stepIndex() === 0">Undo Last Click</button>
          </div>
        }

        <div class="workspace-grid">
          <div class="canvas-column">
            <div class="canvas-wrapper" [style.display]="hasImage() ? 'block' : 'none'">
              <canvas
                #canvas
                (mousedown)="onMouseDown($event)"
                (mousemove)="onMouseMove($event)"
                (mouseup)="onMouseUp($event)"
                (mouseleave)="onMouseUp()"
              ></canvas>
            </div>
            @if (!hasImage()) {
              <div class="empty-canvas-prompt">
                <div class="prompt-icon">📷</div>
                <h3>Upload a Garment Photo</h3>
                <p>Choose an image above (JPEG or PNG). Place your garment flat with a bank card next to it.</p>
              </div>
            }
          </div>

          <div class="guide-column">
            <app-garment-guide
              [stepKey]="currentStep()?.key || null"
              [stepLabel]="currentStep()?.label || null"
              [category]="selectedGarment()?.category || 'top'"
              [garmentDisplayName]="selectedGarment()?.display_name || garmentId()"
            />
          </div>
        </div>

        @if (result(); as r) {
          <div class="results-card">
            <div class="results-header">
              <h3>Calculated Measurements</h3>
              <div class="results-meta">
                @if (r.confidence != null) {
                  <span class="badge" [class.low-conf-badge]="r.fallback_to_manual" [class.method-badge]="!r.fallback_to_manual">
                    Confidence: {{ confidencePercent(r) }}%
                  </span>
                }
                @if (r.points_source) {
                  <span class="badge fit-badge">{{ r.points_source === 'suggested' ? 'Suggested (unconfirmed)' : 'User confirmed' }}</span>
                }
                @if (r.method) {
                  <span class="badge method-badge">{{ r.method }}</span>
                }
              </div>
            </div>
            @if (r.size; as sz) {
              <div class="size-box">
                <div class="size-main">
                  <span class="size-label">Recommended size</span>
                  <span class="size-value">
                    {{ sizeStyle() === 'letter' ? sz.letter : sz.number }}
                  </span>
                  <span class="size-sub">
                    ({{ sizeStyle() === 'letter' ? sz.number : sz.letter }})
                  </span>
                </div>
                <div class="size-toggle">
                  <button type="button" [class.active]="sizeStyle() === 'letter'"
                          (click)="sizeStyle.set('letter')">S / M / L</button>
                  <button type="button" [class.active]="sizeStyle() === 'number'"
                          (click)="sizeStyle.set('number')">34 / 36 / 38</button>
                </div>
                <p class="size-note">
                  Based on {{ sz.basis }}: {{ sz.basis_body_cm }} cm ({{ sz.basis_inches }} in) body.
                  @if (sz.status === 'between') {
                    Between sizes, closest to
                    {{ sizeStyle() === 'letter' ? sz.letter : sz.number }}, next is
                    {{ sizeStyle() === 'letter' ? sz.alt_letter : sz.alt_number }}.
                  }
                  @if (sz.status === 'out_of_range') { Outside the size chart range. }
                </p>
              </div>
            }
            <p class="session-badge">Saved Session ID: <code>{{ r.session_id }}</code></p>

            @if (r.fallback_to_manual) {
              <p class="warn-text">
                Low confidence ({{ confidencePercent(r) }}%): please drag pins to adjust onto exact seams or re-check card corners, then calculate again.
              </p>
            }

            <table class="results-table">
              <thead>
                <tr>
                  <th>Measurement</th>
                  <th>Flat Garment ({{ unitLabel() }})</th>
                  <th>Circumference ({{ unitLabel() }})</th>
                  <th>Estimated Body ({{ unitLabel() }})</th>
                </tr>
              </thead>
              <tbody>
                @for (m of r.measurements; track m.name) {
                  <tr>
                    <td>{{ m.tailor_measure ?? m.name }}</td>
                    <td>{{ formatMeasure(m.flat_cm) }}</td>
                    <td>{{ formatMeasure(m.garment_circumference_cm) }}</td>
                    <td>{{ formatMeasure(m.estimated_body_cm) }}</td>
                  </tr>
                }
              </tbody>
            </table>

            @if (r.warnings && r.warnings.length) {
              @for (w of r.warnings; track w) {
                <p class="warn-text">{{ w }}</p>
              }
            }
          </div>
        }
      }

      @if (activeTab() === 'history') {
        <div class="history-card">
          <div class="history-header">
            <div>
              <h3>Recent Measurement Sessions</h3>
              <p class="subtext">Persisted in PostgreSQL database via Spring Boot repository</p>
            </div>
            <button class="btn-refresh" (click)="loadHistory()" [disabled]="loadingHistory()">
              {{ loadingHistory() ? 'Loading...' : '🔄 Refresh History' }}
            </button>
          </div>

          @if (loadingHistory()) {
            <p class="loading-hint">Loading persisted sessions from database...</p>
          } @else if (historySessions().length === 0) {
            <div class="empty-history">
              <p>No saved sessions found in PostgreSQL database.</p>
              <p class="subtext">Perform a measurement in the <b>Live Measurement</b> tab to store a session.</p>
            </div>
          } @else {
            <table class="history-table">
              <thead>
                <tr>
                  <th>Created At</th>
                  <th>Garment ID</th>
                  <th>Fit</th>
                  <th>Method</th>
                  <th>Size</th>
                  <th>Session ID</th>
                </tr>
              </thead>
              <tbody>
                @for (s of historySessions(); track s.id) {
                  <tr>
                    <td>{{ s.created_at }}</td>
                    <td><b>{{ s.garment_id }}</b></td>
                    <td><span class="badge fit-badge">{{ s.fit }}</span></td>
                    <td><span class="badge method-badge">{{ s.method }}</span></td>
                    <td>{{ s.size_letter ? s.size_letter + ' (' + s.size_number + ')' : '-' }}</td>
                    <td><code>{{ s.id }}</code></td>
                  </tr>
                }
              </tbody>
            </table>
          }
        </div>
      }
    </div>
  `,
  styles: [`
    .measure-container {
      max-width: 1000px;
      margin: 0 auto;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      color: #222;
    }
    .header-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 16px;
      flex-wrap: wrap;
      gap: 12px;
    }
    h2 {
      margin: 0;
      color: #1a237e;
    }
    .subtitle {
      margin: 4px 0 0;
      font-size: 13px;
      color: #64748b;
    }
    .nav-tabs {
      display: flex;
      gap: 8px;
    }
    .tab-btn {
      background: #f1f5f9;
      color: #334155;
      border: 1px solid #cbd5e1;
      padding: 8px 16px;
      border-radius: 6px;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.15s ease;
    }
    .tab-btn.active {
      background: #1e40af;
      color: #ffffff;
      border-color: #1e3a8a;
    }
    .history-card {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      padding: 20px;
      box-shadow: 0 1px 3px rgba(0,0,0,0.05);
    }
    .history-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 16px;
    }
    .history-header h3 {
      margin: 0;
      color: #0f172a;
    }
    .subtext {
      margin: 4px 0 0;
      font-size: 12px;
      color: #64748b;
    }
    .btn-refresh {
      background: #f8fafc;
      border: 1px solid #cbd5e1;
      color: #1e293b;
    }
    .history-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 13px;
    }
    .history-table th, .history-table td {
      padding: 10px 12px;
      border-bottom: 1px solid #f1f5f9;
      text-align: left;
    }
    .history-table th {
      background: #f8fafc;
      color: #475569;
      font-weight: 600;
    }
    .badge {
      display: inline-block;
      padding: 2px 8px;
      border-radius: 12px;
      font-size: 11px;
      font-weight: 600;
      text-transform: uppercase;
    }
    .fit-badge {
      background: #e0f2fe;
      color: #0369a1;
    }
    .method-badge {
      background: #f0fdf4;
      color: #15803d;
    }
    .empty-history {
      padding: 30px;
      text-align: center;
      color: #64748b;
    }
    .loading-hint {
      color: #2563eb;
      font-style: italic;
    }
    .control-panel {
      display: flex;
      flex-wrap: wrap;
      gap: 16px;
      margin-bottom: 16px;
      padding: 12px;
      background: #f7f9fa;
      border: 1px solid #e0e0e0;
      border-radius: 6px;
    }
    label {
      display: flex;
      flex-direction: column;
      font-size: 13px;
      gap: 4px;
    }
    select, input[type="file"] {
      padding: 6px 8px;
      border: 1px solid #ccc;
      border-radius: 4px;
      font-size: 13px;
    }
    .instruction-box {
      margin: 12px 0;
      padding: 10px 14px;
      background: #e8f0fe;
      border-left: 4px solid #1976d2;
      border-radius: 4px;
      display: flex;
      align-items: center;
      gap: 12px;
      flex-wrap: wrap;
    }
    .step-indicator {
      font-weight: bold;
      color: #1565c0;
    }
    .step-label {
      flex: 1;
      font-size: 14px;
    }
    .drag-hint {
      font-size: 13px;
      color: #15803d;
      font-weight: 500;
      margin-left: 6px;
    }
    button {
      padding: 6px 14px;
      font-size: 13px;
      font-weight: 500;
      border-radius: 4px;
      border: 1px solid transparent;
      cursor: pointer;
    }
    .btn-calculate {
      background: #2e7d32;
      color: white;
    }
    .btn-confirm {
      background: #0284c7;
      color: white;
      font-weight: 600;
    }
    .btn-confirm:hover {
      background: #0369a1;
    }
    .btn-calculate:disabled {
      background: #a5d6a7;
      cursor: not-allowed;
    }
    .btn-undo {
      background: #ffffff;
      border: 1px solid #ccc;
      color: #333;
    }
    .btn-undo:disabled {
      color: #aaa;
      cursor: not-allowed;
    }
    .btn-skip {
      background: #fff8e1;
      border: 1px solid #ffe082;
      color: #8d6e63;
    }
    .btn-snap {
      background: #f0fdf4;
      border: 1px solid #86efac;
      color: #166534;
      font-weight: 600;
    }
    .btn-snap.active {
      background: #15803d;
      color: #ffffff;
      border-color: #166534;
    }
    .btn-ai {
      background: #7c3aed;
      color: white;
      font-weight: 600;
      border: 1px solid #6d28d9;
    }
    .btn-ai:hover {
      background: #6d28d9;
    }
    .btn-ai:disabled {
      background: #c4b5fd;
      cursor: not-allowed;
    }
    .canvas-wrapper {
      border: 1px solid #ccc;
      border-radius: 6px;
      overflow: hidden;
      background: #fafafa;
    }
    .workspace-grid {
      display: grid;
      grid-template-columns: 1fr 340px;
      gap: 16px;
      align-items: start;
      margin-top: 12px;
    }
    @media (max-width: 960px) {
      .workspace-grid {
        grid-template-columns: 1fr;
      }
    }
    .empty-canvas-prompt {
      padding: 48px 24px;
      text-align: center;
      background: #fafafa;
      border: 2px dashed #d1d5db;
      border-radius: 8px;
      color: #6b7280;
    }
    .prompt-icon {
      font-size: 36px;
      margin-bottom: 8px;
    }
    .empty-canvas-prompt h3 {
      margin: 0 0 6px 0;
      color: #374151;
    }
    .empty-canvas-prompt p {
      margin: 0;
      font-size: 13px;
    }
    canvas {
      width: 100%;
      display: block;
      cursor: crosshair;
    }
    .results-card {
      margin-top: 24px;
      padding: 16px;
      background: #ffffff;
      border: 1px solid #e0e0e0;
      border-radius: 6px;
      box-shadow: 0 2px 4px rgba(0,0,0,0.04);
    }
    .results-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 8px;
    }
    .results-header h3 {
      margin: 0;
    }
    .results-meta {
      display: flex;
      gap: 6px;
      flex-wrap: wrap;
    }
    .low-conf-badge {
      background: #fef3c7;
      color: #b45309;
    }
    .size-box {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 12px 20px;
      margin: 12px 0;
      padding: 12px 16px;
      background: #f0fdf4;
      border: 1px solid #86efac;
      border-radius: 6px;
    }
    .size-label {
      font-size: 12px;
      font-weight: 700;
      text-transform: uppercase;
      color: #166534;
    }
    .size-value {
      font-size: 30px;
      font-weight: 800;
      color: #15803d;
      margin: 0 6px 0 10px;
    }
    .size-sub {
      color: #64748b;
    }
    .size-toggle {
      display: flex;
      gap: 6px;
      margin-left: auto;
    }
    .size-toggle button {
      background: #fff;
      border: 1px solid #cbd5e1;
      color: #334155;
    }
    .size-toggle button.active {
      background: #15803d;
      border-color: #166534;
      color: #fff;
    }
    .size-note {
      flex-basis: 100%;
      margin: 0;
      font-size: 12px;
      color: #475569;
    }
    .session-badge {
      font-size: 13px;
      color: #555;
    }
    .results-table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 10px;
    }
    .results-table th, .results-table td {
      border: 1px solid #e0e0e0;
      padding: 8px 12px;
      text-align: right;
    }
    .results-table th:first-child, .results-table td:first-child {
      text-align: left;
    }
    .results-table th {
      background: #f5f5f5;
      font-weight: 600;
    }
    .error-box {
      color: #d32f2f;
      background: #ffebee;
      padding: 8px 12px;
      border-radius: 4px;
      border: 1px solid #ffcdd2;
    }
    .hint-box {
      color: #1e40af;
      background: #eff6ff;
      padding: 8px 12px;
      border-radius: 4px;
      border: 1px solid #bfdbfe;
      font-size: 13px;
      margin-bottom: 10px;
    }
    .warn-text {
      color: #f57c00;
      margin-top: 8px;
    }
  `],
})
export class MeasureComponent {
  private http = inject(HttpClient);
  private cardDetector = inject(CardDetectorService);
  @ViewChild('canvas', { static: false }) canvasRef!: ElementRef<HTMLCanvasElement>;

  garments = signal<GarmentInfo[]>([]);
  garmentId = signal('');
  selectedGarment = computed(() => this.garments().find((g) => g.id === this.garmentId()) || null);
  steps = signal<Step[]>([]);
  clicks = signal<Record<string, XY>>({});
  stepIndex = signal(0);
  hasImage = signal(false);
  busy = signal(false);
  error = signal('');
  hint = signal('');
  result = signal<MeasureResult | null>(null);

  cardSnapMode = signal(true);
  isCardStep = computed(() => !!this.currentStep()?.key.startsWith('card:'));
  predictingLandmarks = signal(false);
  pointsSource = signal<'user_confirmed' | 'suggested'>('user_confirmed');
  displayUnit = signal<'cm' | 'inch'>('cm');
  sizeStyle = signal<'letter' | 'number'>('letter');

  activeTab = signal<'measure' | 'history'>('measure');
  historySessions = signal<SessionHistoryItem[]>([]);
  loadingHistory = signal(false);

  fit = 'regular';
  private img: HTMLImageElement | null = null;
  private draggingKey: string | null = null;
  private dragStartPos: { x: number; y: number } | null = null;
  private hasDragged = false;

  constructor() {
    this.http.get<GarmentInfo[]>('/api/garments').subscribe({
      next: (list) => this.garments.set(list),
      error: () => this.error.set('Cannot reach backend. Make sure Spring Boot and Python FastAPI are running.'),
    });
  }

  switchTab(tab: 'measure' | 'history') {
    this.activeTab.set(tab);
    if (tab === 'history') {
      this.loadHistory();
    }
  }

  loadHistory() {
    this.loadingHistory.set(true);
    this.http.get<SessionHistoryItem[]>('/api/sessions').subscribe({
      next: (list) => {
        this.historySessions.set(list);
        this.loadingHistory.set(false);
      },
      error: () => {
        this.loadingHistory.set(false);
      },
    });
  }

  currentStep(): Step | null {
    return this.steps()[this.stepIndex()] ?? null;
  }

  selectGarment(id: string) {
    this.garmentId.set(id);
    this.result.set(null);
    this.resetClicks();
    if (!id) {
      this.steps.set([]);
      return;
    }
    this.http.get<{ id: string; points: PointSpec[] }>(`/api/garments/${id}`).subscribe({
      next: (spec) => {
        const garmentSteps = spec.points.map((p) => ({
          key: p.name,
          label: p.instruction,
          required: p.required ?? true,
        }));
        this.steps.set([...CARD_STEPS, ...garmentSteps]);
        this.redraw();
      },
      error: () => this.error.set(`Could not load spec for garment: ${id}`),
    });
  }

  confirmPoints() {
    this.pointsSource.set('user_confirmed');
    this.hint.set('Garment points confirmed. Click Calculate Measurements.');
  }

  toggleCardSnap() {
    this.cardSnapMode.update((v) => !v);
  }

  suggestPoints() {
    if (!this.img || !this.garmentId()) {
      return;
    }
    this.predictingLandmarks.set(true);
    this.error.set('');

    const c = this.clicks();
    const hasCard = !!(c['card:top_left'] && c['card:top_right'] && c['card:bottom_right'] && c['card:bottom_left']);
    const cardPayload = hasCard
      ? {
          top_left: c['card:top_left'],
          top_right: c['card:top_right'],
          bottom_right: c['card:bottom_right'],
          bottom_left: c['card:bottom_left'],
        }
      : undefined;

    let garmentBbox: { x_min: number; y_min: number; x_max: number; y_max: number } | undefined;
    if (this.canvasRef) {
      const ctx = this.canvasRef.nativeElement.getContext('2d');
      if (ctx) {
        garmentBbox =
          this.cardDetector.estimateGarmentBbox(
            ctx,
            this.img.naturalWidth,
            this.img.naturalHeight,
            cardPayload
          ) ?? undefined;
      }
    }

    const payload: Record<string, unknown> = {
      garment_id: this.garmentId(),
      image_width: this.img.naturalWidth,
      image_height: this.img.naturalHeight,
      ...(cardPayload ? { card: cardPayload } : {}),
      ...(garmentBbox ? { garment_bbox: garmentBbox } : {}),
    };

    this.http.post<{ garment_id: string; points: Record<string, XY>; confidence: number }>(
      '/api/predict-landmarks',
      payload
    ).subscribe({
      next: (res) => {
        this.predictingLandmarks.set(false);
        this.clicks.update((existing) => ({
          ...existing,
          ...res.points,
        }));
        this.pointsSource.set('suggested');
        this.hint.set(
          'Suggested points placed. Drag pins to adjust onto exact seams before clicking Calculate Measurements.'
        );
        this.stepIndex.set(hasCard ? this.steps().length : 0);
        this.redraw();
      },
      error: () => {
        this.predictingLandmarks.set(false);
        this.error.set('Could not suggest points. Please place points manually.');
      },
    });
  }

  onFile(evt: Event) {
    const file = (evt.target as HTMLInputElement).files?.[0];
    if (!file) {
      return;
    }
    if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size > 25_000_000) {
      this.error.set('Please choose a valid JPG, PNG, or WebP photo under 25 MB.');
      return;
    }
    this.error.set('');
    this.hint.set('');
    const img = new Image();
    img.onload = () => {
      this.img = img;
      this.hasImage.set(true);
      this.result.set(null);
      this.resetClicks();
      setTimeout(() => {
        this.redraw();
        if (this.cardSnapMode()) {
          this.hint.set('Photo loaded. Click once anywhere on the bank card to snap all 4 corners (or turn off 1-Click Card Snap to click corners manually).');
        }
      }, 50);
    };
    img.src = URL.createObjectURL(file);
  }

  private getMouseImagePos(evt: MouseEvent): { imgX: number; imgY: number } | null {
    if (!this.img || !this.canvasRef) {
      return null;
    }
    const canvas = this.canvasRef.nativeElement;
    const rect = canvas.getBoundingClientRect();
    const scaleX = this.img.naturalWidth / rect.width;
    const scaleY = this.img.naturalHeight / rect.height;
    const imgX = Math.round((evt.clientX - rect.left) * scaleX);
    const imgY = Math.round((evt.clientY - rect.top) * scaleY);
    return { imgX, imgY };
  }

  private findNearbyPoint(imgX: number, imgY: number): string | null {
    if (!this.img || !this.canvasRef) {
      return null;
    }
    const canvas = this.canvasRef.nativeElement;
    const rect = canvas.getBoundingClientRect();
    const scaleX = this.img.naturalWidth / rect.width;
    // 16px radius in screen pixels converted to image pixel scale
    const hitRadius = 16 * scaleX;

    for (const [key, p] of Object.entries(this.clicks())) {
      const dist = Math.hypot(p.x - imgX, p.y - imgY);
      if (dist <= hitRadius) {
        return key;
      }
    }
    return null;
  }

  onMouseDown(evt: MouseEvent) {
    const pos = this.getMouseImagePos(evt);
    if (!pos) {
      return;
    }
    const nearby = this.findNearbyPoint(pos.imgX, pos.imgY);
    if (nearby) {
      this.draggingKey = nearby;
      this.dragStartPos = { x: pos.imgX, y: pos.imgY };
      this.hasDragged = false;
    } else {
      this.draggingKey = null;
      this.dragStartPos = { x: pos.imgX, y: pos.imgY };
      this.hasDragged = false;
    }
  }

  onMouseMove(evt: MouseEvent) {
    const pos = this.getMouseImagePos(evt);
    if (!pos || !this.canvasRef) {
      return;
    }
    const canvas = this.canvasRef.nativeElement;

    if (this.draggingKey) {
      const dist = this.dragStartPos
        ? Math.hypot(pos.imgX - this.dragStartPos.x, pos.imgY - this.dragStartPos.y)
        : 0;
      if (dist > 3) {
        this.hasDragged = true;
      }
      this.clicks.update((c) => ({ ...c, [this.draggingKey!]: { x: pos.imgX, y: pos.imgY } }));
      canvas.style.cursor = 'grabbing';
      this.redraw();
    } else {
      const nearby = this.findNearbyPoint(pos.imgX, pos.imgY);
      if (nearby) {
        canvas.style.cursor = 'grab';
      } else {
        canvas.style.cursor = this.currentStep() ? 'crosshair' : 'default';
      }
    }
  }

  onMouseUp(evt?: MouseEvent) {
    if (this.draggingKey) {
      this.draggingKey = null;
      this.dragStartPos = null;
      this.hasDragged = false;
      if (this.canvasRef) {
        this.canvasRef.nativeElement.style.cursor = 'grab';
      }
      this.redraw();
      return;
    }

    if (!this.hasDragged && this.dragStartPos && evt) {
      const step = this.currentStep();
      if (step) {
        const pos = this.getMouseImagePos(evt);
        if (pos) {
          // If in Card Snap mode and on card steps, attempt 1-Click Card Snap
          if (step.key.startsWith('card:') && this.cardSnapMode() && this.canvasRef) {
            const ctx = this.canvasRef.nativeElement.getContext('2d');
            if (ctx && this.img) {
              const corners = this.cardDetector.snapCardAt(
                ctx,
                pos.imgX,
                pos.imgY,
                this.img.naturalWidth,
                this.img.naturalHeight
              );
              if (corners) {
                this.clicks.update((c) => ({
                  ...c,
                  'card:top_left': corners.top_left,
                  'card:top_right': corners.top_right,
                  'card:bottom_right': corners.bottom_right,
                  'card:bottom_left': corners.bottom_left,
                }));
                // Advance past all 4 card steps directly to garment landmarks!
                this.stepIndex.set(4);
                this.hint.set('Card corners snapped (red outline). Drag any red corner if slightly off before continuing.');
                this.redraw();
                return;
              }
              this.hint.set('Could not find a clear card rectangle at that click. Click closer to the card center, or turn off 1-Click Card Snap to click the 4 corners manually.');
            }
          }

          // Fallback / standard single-point click
          this.clicks.update((c) => ({ ...c, [step.key]: { x: pos.imgX, y: pos.imgY } }));
          this.stepIndex.update((i) => i + 1);
          this.redraw();
        }
      }
    }
    this.dragStartPos = null;
    this.hasDragged = false;
  }

  skip() {
    this.stepIndex.update((i) => i + 1);
  }

  undo() {
    const i = this.stepIndex() - 1;
    if (i < 0) {
      return;
    }
    this.stepIndex.set(i);
    const key = this.steps()[i]?.key;
    if (key) {
      this.clicks.update((c) => {
        const copy = { ...c };
        delete copy[key];
        return copy;
      });
    }
    this.redraw();
  }

  submit() {
    const c = this.clicks();
    if (!c['card:top_left'] || !c['card:top_right'] || !c['card:bottom_right'] || !c['card:bottom_left']) {
      this.error.set('Please place all 4 bank card corners first.');
      this.stepIndex.set(0);
      return;
    }
    const body = {
      garment_id: this.garmentId(),
      fit: this.fit,
      points_source: this.pointsSource(),
      card: {
        top_left: c['card:top_left'],
        top_right: c['card:top_right'],
        bottom_right: c['card:bottom_right'],
        bottom_left: c['card:bottom_left'],
      },
      points: Object.fromEntries(
        Object.entries(c).filter(([k]) => !k.startsWith('card:'))
      ),
    };

    this.busy.set(true);
    this.error.set('');
    this.http.post<MeasureResult>('/api/measure', body).subscribe({
      next: (res) => {
        this.result.set(res);
        this.busy.set(false);
      },
      error: (err) => {
        this.busy.set(false);
        const detail = err?.error?.detail;
        if (typeof detail === 'string') {
          this.error.set(detail);
        } else if (Array.isArray(detail) && detail.length > 0 && typeof detail[0]?.msg === 'string') {
          this.error.set(`Invalid input: ${detail[0].msg}`);
        } else if (err?.status >= 500 || err?.status === 0) {
          this.error.set('Server or database error while calculating/saving. Verify backend and database are running.');
        } else {
          this.error.set('Measurement failed. Please check corner placements.');
        }
      },
    });
  }

  unitLabel(): string {
    return this.displayUnit() === 'inch' ? 'in' : 'cm';
  }

  formatMeasure(cm: number | null | undefined): string {
    if (cm == null) {
      return '-';
    }
    if (this.displayUnit() === 'inch') {
      return `${(cm / 2.54).toFixed(1)} in`;
    }
    return `${cm} cm`;
  }

  confidencePercent(r: MeasureResult): number {
    return Math.round((r.confidence ?? 0) * 100);
  }

  private resetClicks() {
    this.clicks.set({});
    this.stepIndex.set(0);
    this.pointsSource.set('user_confirmed');
    this.hint.set('');
  }

  private redraw() {
    if (!this.canvasRef || !this.img) {
      return;
    }
    const canvas = this.canvasRef.nativeElement;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return;
    }

    canvas.width = this.img.naturalWidth;
    canvas.height = this.img.naturalHeight;
    ctx.drawImage(this.img, 0, 0);

    const r = Math.max(6, Math.round(canvas.width / 180));
    ctx.lineWidth = Math.max(2, Math.round(r / 3));
    ctx.font = `bold ${Math.round(r * 2.5)}px sans-serif`;

    // Draw the 4-sided red card outline so users immediately spot any card mis-snap
    const allClicks = this.clicks();
    const tl = allClicks['card:top_left'];
    const tr = allClicks['card:top_right'];
    const br = allClicks['card:bottom_right'];
    const bl = allClicks['card:bottom_left'];
    if (tl && tr && br && bl) {
      ctx.save();
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = Math.max(3, Math.round(r / 2));
      ctx.beginPath();
      ctx.moveTo(tl.x, tl.y);
      ctx.lineTo(tr.x, tr.y);
      ctx.lineTo(br.x, br.y);
      ctx.lineTo(bl.x, bl.y);
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
    }

    for (const [key, p] of Object.entries(allClicks)) {
      const isCard = key.startsWith('card:');
      const isBeingDragged = key === this.draggingKey;

      // Draw highlighted golden halo ring when being dragged
      if (isBeingDragged) {
        ctx.save();
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = Math.max(3, Math.round(r / 2));
        ctx.beginPath();
        ctx.arc(p.x, p.y, r * 1.8, 0, 2 * Math.PI);
        ctx.stroke();
        ctx.restore();
      }

      ctx.strokeStyle = isCard ? '#e53935' : '#1e88e5';
      ctx.fillStyle = ctx.strokeStyle;

      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, 2 * Math.PI);
      ctx.stroke();

      const label = key.replace('card:', '');
      ctx.fillText(label, p.x + r * 1.5, p.y - r);
    }
  }
}

