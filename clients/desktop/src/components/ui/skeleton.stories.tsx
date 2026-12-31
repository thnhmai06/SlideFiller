/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: skeleton.stories.tsx
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import type { Meta, StoryObj } from "@storybook/react-vite";
import { Skeleton } from "@/components/ui/skeleton";
import { dark, width } from "@/components/ui/story-setup";

const meta = { component: Skeleton, decorators: [width(320)] } satisfies Meta<typeof Skeleton>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Panel: Story = { args: { height: 86, radius: "var(--radius-panel)" } };
export const Dark: Story = { ...Panel, globals: dark.globals, decorators: [width(320), ...dark.decorators] };
