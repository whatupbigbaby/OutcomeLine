import { CommonModule } from '@angular/common';
import { Component, ElementRef, EventEmitter, Input, Output, ViewChild } from '@angular/core';
import {
  NEEDLE_MOVER_GRADIENT_STOPS,
  adjustNeedleMoverScoreFromKey,
  clampNeedleMoverScore,
  formatNeedleMoverScore,
  interpolateNeedleMoverColor,
  needleMoverAngleToScore,
  needleMoverBandLabel,
  needleMoverScoreToAngle,
  roundNeedleMoverScore,
} from '@value-trak/types';

type GaugeSize = 'compact' | 'large';

let gaugeId = 0;

@Component({
  selector: 'ivt-needle-mover-gauge',
  imports: [CommonModule],
  templateUrl: './needle-mover-gauge.component.html',
  styleUrl: './needle-mover-gauge.component.css',
})
export class NeedleMoverGaugeComponent {
  @ViewChild('gaugeSvg', { static: true }) private gaugeSvg?: ElementRef<SVGSVGElement>;

  @Input() set value(next: number | string | null | undefined) {
    this.currentValue = roundNeedleMoverScore(next);
  }
  get value() {
    return this.currentValue;
  }

  @Input() interactive = true;
  @Input() readOnly = false;
  @Input() disabled = false;
  @Input() error = '';
  @Input() size: GaugeSize = 'large';
  @Input() showTicks = true;
  @Input() showLabels = true;
  @Input() labelledBy = 'Impact Index';

  @Output() valueChange = new EventEmitter<number>();
  @Output() settled = new EventEmitter<number>();

  protected readonly trackPath = describeArc(-180, 0);
  protected readonly hitPath = describeArc(-180, 0, 144);
  protected readonly ticks = Array.from({ length: 11 }, (_, index) => {
    const score = index;
    const angle = needleMoverScoreToAngle(score);
    return {
      score,
      label: String(score),
      major: score % 5 === 0,
      x1: polarPoint(angle, score % 5 === 0 ? 108 : 114).x,
      y1: polarPoint(angle, score % 5 === 0 ? 108 : 114).y,
      x2: polarPoint(angle, 122).x,
      y2: polarPoint(angle, 122).y,
    };
  });
  protected readonly gradientId = `needle-mover-gradient-${++gaugeId}`;
  protected readonly gradientStops = NEEDLE_MOVER_GRADIENT_STOPS;
  protected dragging = false;
  protected settling = false;

  private currentValue = 5;
  private activePointerId: number | null = null;

  protected get activePath() {
    return describeArc(-180, needleMoverScoreToAngle(this.currentValue));
  }

  protected get scoreText() {
    return formatNeedleMoverScore(this.currentValue);
  }

  protected get bandLabel() {
    return needleMoverBandLabel(this.currentValue);
  }

  protected get activeColor() {
    return interpolateNeedleMoverColor(this.currentValue);
  }

  protected get needleTransform() {
    const angle = needleMoverScoreToAngle(this.currentValue);
    return `rotate(${angle + 90} 160 160)`;
  }

  protected get ariaValueText() {
    return `${this.scoreText} out of 10, ${this.bandLabel}`;
  }

  protected get isInteractive() {
    return this.interactive && !this.readOnly && !this.disabled;
  }

  protected get hostClasses() {
    return {
      'is-compact': this.size === 'compact',
      'is-disabled': this.disabled,
      'is-readonly': this.readOnly || !this.interactive,
      'is-dragging': this.dragging,
      'is-settling': this.settling,
      'has-error': Boolean(this.error),
    };
  }

  protected onPointerDown(event: PointerEvent) {
    if (!this.isInteractive) {
      return;
    }
    event.preventDefault();
    this.dragging = true;
    this.settling = false;
    this.activePointerId = event.pointerId;
    this.gaugeSvg?.nativeElement.setPointerCapture(event.pointerId);
    this.updateFromPointer(event, true);
  }

  protected onPointerMove(event: PointerEvent) {
    if (!this.dragging || event.pointerId !== this.activePointerId) {
      return;
    }
    event.preventDefault();
    this.updateFromPointer(event, true);
  }

  protected onPointerUp(event: PointerEvent) {
    if (event.pointerId !== this.activePointerId) {
      return;
    }
    event.preventDefault();
    this.dragging = false;
    this.settling = true;
    this.activePointerId = null;
    this.gaugeSvg?.nativeElement.releasePointerCapture(event.pointerId);
    this.commitValue(roundNeedleMoverScore(this.currentValue), true);
    window.setTimeout(() => {
      this.settling = false;
    }, 180);
  }

  protected onPointerCancel(event: PointerEvent) {
    if (event.pointerId === this.activePointerId) {
      this.dragging = false;
      this.activePointerId = null;
    }
  }

  protected onKeydown(event: KeyboardEvent) {
    if (!this.isInteractive) {
      return;
    }
    if (!['ArrowRight', 'ArrowUp', 'ArrowLeft', 'ArrowDown', 'Home', 'End'].includes(event.key)) {
      return;
    }
    event.preventDefault();
    this.commitValue(adjustNeedleMoverScoreFromKey(this.currentValue, event.key, event.shiftKey), true);
    this.settled.emit(this.currentValue);
  }

  private updateFromPointer(event: PointerEvent, emit: boolean) {
    const svg = this.gaugeSvg?.nativeElement;
    if (!svg) {
      return;
    }
    const rect = svg.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 320;
    const y = ((event.clientY - rect.top) / rect.height) * 200;
    let angle = (Math.atan2(y - 160, x - 160) * 180) / Math.PI;
    if (angle > 0) {
      angle = x < 160 ? -180 : 0;
    }
    this.commitValue(needleMoverAngleToScore(angle), emit);
  }

  private commitValue(next: number, emit: boolean) {
    const normalized = roundNeedleMoverScore(clampNeedleMoverScore(next));
    if (normalized === this.currentValue) {
      return;
    }
    this.currentValue = normalized;
    if (emit) {
      this.valueChange.emit(this.currentValue);
    }
  }
}

function describeArc(startAngle: number, endAngle: number, radius = 126) {
  const start = polarPoint(startAngle, radius);
  const end = polarPoint(endAngle, radius);
  const largeArcFlag = Math.abs(endAngle - startAngle) > 180 ? 1 : 0;
  return `M ${start.x} ${start.y} A ${radius} ${radius} 0 ${largeArcFlag} 1 ${end.x} ${end.y}`;
}

function polarPoint(angle: number, radius: number) {
  const radians = (angle * Math.PI) / 180;
  return {
    x: 160 + radius * Math.cos(radians),
    y: 160 + radius * Math.sin(radians),
  };
}
