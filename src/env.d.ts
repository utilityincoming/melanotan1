/// <reference types="astro/client" />

declare namespace App {
  interface Locals {
    /** Reference ids of the chapter being rendered, in citation order. */
    citations?: string[];
  }
}
