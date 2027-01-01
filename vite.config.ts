import { defineConfig } from 'vite'

// Keep the renderer cacheable independently from the station model.
export default defineConfig({
  base: './',
  build:{
    rolldownOptions:{
      output:{
        codeSplitting:{
          groups:[
            {name:'three-core',test:/three\.core\.js$/,priority:3},
            {name:'three-tsl',test:/three\.tsl\.js$/,priority:2},
            {name:'three-renderer',test:/three\.(?:webgpu|module)\.js$/,priority:1}
          ]
        }
      }
    }
  }
})
