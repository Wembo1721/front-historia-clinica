import { Directive, ElementRef, HostListener, Optional, Self } from '@angular/core';
import { NgControl } from '@angular/forms';

@Directive({
  selector: '[appUppercase]',
  standalone: true
})
export class UppercaseDirective {

  constructor(
    // Cambiamos el tipo para soportar ambos elementos del DOM
    private readonly el: ElementRef<HTMLInputElement | HTMLTextAreaElement>,
    @Optional() @Self() private readonly control: NgControl | null
  ) {}

  @HostListener('input', ['$event'])
  onInput(event: Event): void {
    // Validamos si es un Input o un Textarea
    if (!(event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement)) {
      return;
    }

    const input = event.target;
    const uppercaseValue = input.value.toUpperCase();

    if (input.value !== uppercaseValue) {
      this.el.nativeElement.value = uppercaseValue;
      this.control?.control?.setValue(uppercaseValue, { emitEvent: false });
    }
  }
}
