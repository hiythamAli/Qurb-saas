import * as React from 'react'
import {Slot} from '@radix-ui/react-slot'
import {cva} from 'class-variance-authority'
import {twMerge} from 'tailwind-merge'
const styles=cva('q-button',{variants:{variant:{primary:'q-primary',secondary:'q-secondary'}}})
export function Button({asChild,variant='primary',className,...props}:React.ButtonHTMLAttributes<HTMLButtonElement>&{asChild?:boolean,variant?:'primary'|'secondary'}){
 const Tag=asChild?Slot:'button'
 return <Tag className={twMerge(styles({variant}),className)} {...props}/>
}
