// New card's project list step: search, pick, add, use a folder, remove.
import type { JSX } from '@solidjs/web';
import { For, Show } from 'solid-js';
import { Button } from '../kit/button.tsx';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandGroupLabel,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from '../kit/command.tsx';
import { Kbd, KbdGroup } from '../kit/kbd.tsx';
import { listen } from '../kit/listen.ts';
import { tagColor } from '../sessions/labels.ts';
import type { Project } from '../settings/schema.ts';
import { icons } from '../ui/icons.tsx';
import { projectInitials, shortPath } from './model.ts';
import { filterProjects } from './projects.ts';

function ProjectBadge(props: { name: string }): JSX.Element {
  const color = () => tagColor(props.name);
  return (
    <span
      class="inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-sm px-0.5 font-semibold text-[.625rem] leading-none tracking-wide"
      style={{ color: color(), 'background-color': `color-mix(in srgb, ${color()} 15%, transparent)` }}
      aria-hidden="true"
    >
      {projectInitials(props.name)}
    </span>
  );
}

export type ProjectPickerProps = {
  projects: Project[];
  query: string;
  onQueryChange: (q: string) => void;
  highlight: string;
  onHighlightChange: (id: string) => void;
  onPickProject: (project: Project) => void;
  onUseFolder: () => void;
  onAddProject: () => void;
  onRemove: (path: string) => void;
  searchRef?: (el: HTMLInputElement | null) => void;
};

/** The picker's first row, Use a folder…: highlighted when it opens. */
export const FIRST_ROW = 'action:use';

/**
 * The row to highlight for a search: the first matching project while one is
 * typed, so Enter picks it, else the first row.
 */
export function highlightFor(projects: Project[], query: string): string {
  const first = query.trim() ? filterProjects(projects, query)[0] : undefined;
  return first ? `project:${first.path}` : FIRST_ROW;
}

export function ProjectPicker(props: ProjectPickerProps): JSX.Element {
  const filtered = () => filterProjects(props.projects, props.query);
  const run = (value: string) => {
    if (value === 'action:use') return props.onUseFolder();
    if (value === 'action:add') return props.onAddProject();
    if (value.startsWith('project:')) {
      const path = value.slice('project:'.length);
      const project = props.projects.find((p) => p.path === path);
      if (project) props.onPickProject(project);
    }
  };
  return (
    <div class="flex min-h-0 min-w-0 flex-col gap-1 overflow-hidden">
      <Command
        class="min-h-0 min-w-0 flex-1 overflow-hidden bg-transparent p-0"
        filter={false}
        autoHighlight={false}
        query={props.query}
        onQueryChange={(q) => {
          props.onQueryChange(q);
          props.onHighlightChange(highlightFor(props.projects, q));
        }}
        value={props.highlight}
        onValueChange={(value) => {
          if (value != null) props.onHighlightChange(value);
        }}
        onAction={run}
      >
        <CommandInput
          aria-label="Search projects"
          placeholder="Search projects…"
          autocomplete="off"
          spellcheck="false"
          ref={(el: HTMLInputElement) => props.searchRef?.(el)}
        />
        <CommandEmpty class="py-2.5 text-sm text-muted-foreground">No matching projects</CommandEmpty>
        <CommandList class="max-h-[min(20rem,50vh)]">
          <CommandGroup class="p-0.5 pt-1.5">
            <CommandItem value="action:use" label="Use a folder…" class="h-8 gap-2 py-1">
              {icons.folder()}
              <span>Use a folder…</span>
            </CommandItem>
            <CommandItem value="action:add" label="Add project…" class="h-8 gap-2 py-1">
              {icons.plus()}
              <span>Add project…</span>
            </CommandItem>
          </CommandGroup>
          <Show when={filtered().length}>
            <CommandSeparator class="my-0.5" />
            <CommandGroup class="p-0.5 **:data-[slot=command-group-label]:px-1.5 **:data-[slot=command-group-label]:py-1">
              <CommandGroupLabel>Projects</CommandGroupLabel>
              <For each={filtered()}>
                {(project) => (
                  <CommandItem
                    value={`project:${project.path}`}
                    label={project.name}
                    class="group h-8 min-w-0 gap-2 overflow-hidden py-1"
                  >
                    <ProjectBadge name={project.name} />
                    <span class="min-w-0 flex-1 truncate">{project.name}</span>
                    <span
                      class="min-w-0 max-w-[40%] shrink truncate text-xs text-muted-foreground"
                      title={project.path}
                    >
                      {shortPath(project.path)}
                    </span>
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      class="shrink-0 opacity-0 group-hover:opacity-100 group-data-highlighted/command-item:opacity-100"
                      aria-label={`Remove ${project.name}`}
                      ref={listen('click', (e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        props.onRemove(project.path);
                      })}
                    >
                      {icons.trash()}
                    </Button>
                  </CommandItem>
                )}
              </For>
            </CommandGroup>
          </Show>
        </CommandList>
      </Command>
      <p class="m-0 flex items-center gap-3 px-0.5 text-[.75rem] text-muted-foreground">
        <span class="inline-flex items-center gap-1">
          <KbdGroup>
            <Kbd>↑</Kbd>
            <Kbd>↓</Kbd>
          </KbdGroup>
          Navigate
        </span>
        <span class="inline-flex items-center gap-1">
          <Kbd>Enter</Kbd>Select
        </span>
        <span class="inline-flex items-center gap-1">
          <Kbd>Esc</Kbd>Close
        </span>
      </p>
    </div>
  );
}

export { ProjectBadge };
