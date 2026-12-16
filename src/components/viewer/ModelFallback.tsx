"use client";

import { Component, type ReactNode } from "react";

export class ModelFallback extends Component<{
  slug: string;
  children: ReactNode;
}> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    const folder = `/projects/${this.props.slug}`;
    return (
      <div className="p-4 text-center">
        <img
          src={folder + "/preview.png"}
          alt="CAD preview"
          className="mx-auto max-h-80 rounded-lg"
        />
        <p className="mt-4">
          The interactive viewer couldn’t load.{" "}
          <a href={folder + "/model.glb"} download className="underline">
            Download the 3D model
          </a>
        </p>
      </div>
    );
  }
}
