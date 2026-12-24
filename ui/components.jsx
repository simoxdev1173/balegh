// Adapted from shadcn/ui's New York components with Balegh CSS in place of utility classes.
import React from 'react';
import {
  ScrollArea as ScrollAreaPrimitive,
  Progress as ProgressPrimitive,
  Avatar as AvatarPrimitive,
  Dialog as DialogPrimitive,
} from 'radix-ui';

export function ScrollArea({ children, ...props }) {
  return (
    <ScrollAreaPrimitive.Root data-slot="scroll-area" {...props}>
      <ScrollAreaPrimitive.Viewport data-slot="scroll-area-viewport">{children}</ScrollAreaPrimitive.Viewport>
      <ScrollAreaPrimitive.ScrollAreaScrollbar data-slot="scroll-area-scrollbar" orientation="vertical">
        <ScrollAreaPrimitive.ScrollAreaThumb data-slot="scroll-area-thumb" />
      </ScrollAreaPrimitive.ScrollAreaScrollbar>
      <ScrollAreaPrimitive.Corner />
    </ScrollAreaPrimitive.Root>
  );
}

export function Progress({ value, ...props }) {
  return (
    <ProgressPrimitive.Root data-slot="progress" value={value} {...props}>
      <ProgressPrimitive.Indicator data-slot="progress-indicator" style={{ width: value + '%' }} />
    </ProgressPrimitive.Root>
  );
}

export function Avatar({ index }) {
  return (
    <AvatarPrimitive.Root data-slot="avatar">
      <AvatarPrimitive.Image src={'avatar-' + index + '.webp'} alt="" />
    </AvatarPrimitive.Root>
  );
}

export function DialogContent({ children, title, close }) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay data-slot="dialog-overlay" />
      <DialogPrimitive.Content data-slot="dialog-content" aria-describedby={undefined}>
        <div className="row">
          <DialogPrimitive.Title>{title}</DialogPrimitive.Title>
          <DialogPrimitive.Close aria-label={close}>×</DialogPrimitive.Close>
        </div>
        {children}
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}
